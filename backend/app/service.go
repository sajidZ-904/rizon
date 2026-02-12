package app

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"

	"rizon-backend/config"
	"rizon-backend/email"
	"rizon-backend/models"
	"rizon-backend/ratelimit"
	"rizon-backend/slack"
	store "rizon-backend/store/mongo"
)

type ServiceDeps struct {
	Cfg     config.Config
	Repos   store.Repos
	Slack   slack.Client
	Email   email.Sender
	Limiter *ratelimit.FixedWindowLimiter
}

type Service struct {
	Cfg     config.Config
	Repos   store.Repos
	Slack   slack.Client
	Email   email.Sender
	Limiter *ratelimit.FixedWindowLimiter
	JWT     JWTService
}

func NewService(deps ServiceDeps) *Service {
	return &Service{
		Cfg:     deps.Cfg,
		Repos:   deps.Repos,
		Slack:   deps.Slack,
		Email:   deps.Email,
		Limiter: deps.Limiter,
		JWT:     JWTService{Secret: deps.Cfg.JWTSecret},
	}
}

func (s *Service) HandleHealth(w http.ResponseWriter, r *http.Request) {
	WriteJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (s *Service) HandleRequestLink(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email       string `json:"email"`
		RedirectURL string `json:"redirectUrl"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		WriteError(w, http.StatusBadRequest, "invalid_json")
		return
	}

	email := strings.TrimSpace(strings.ToLower(body.Email))
	if !LooksLikeEmail(email) {
		WriteError(w, http.StatusBadRequest, "invalid_email")
		return
	}

	ip := ClientIP(r)
	reqKey := fmt.Sprintf("%s|%s", ip, email)
	if !s.Limiter.Allow(reqKey) {
		WriteError(w, http.StatusTooManyRequests, "rate_limited")
		return
	}

	ctx := r.Context()

	user, err := s.findOrCreateUser(ctx, email)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "user_error")
		return
	}

	token, tokenHash, err := NewMagicToken()
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "token_error")
		return
	}

	expiresAt := time.Now().Add(15 * time.Minute)
	_, err = s.Repos.MagicLinks.InsertOne(ctx, models.MagicLink{
		UserID:     user.ID,
		Email:      email,
		TokenHash:  tokenHash,
		ExpiresAt:  expiresAt,
		CreatedAt:  time.Now(),
		RequestIP:  ip,
		UserAgent:  r.UserAgent(),
		RequestKey: reqKey,
	})
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "persist_error")
		return
	}

	loginBase := strings.TrimSpace(body.RedirectURL)
	if loginBase == "" || !s.isAllowedRedirect(loginBase) {
		loginBase = strings.TrimRight(s.Cfg.AppLinkBase, "/")
	}
	loginLink := appendToken(loginBase, token)

	if err := s.Email.SendLoginLink(ctx, email, loginLink); err != nil {
		log.Printf("email_send_error to=%s err=%v", email, err)
		if s.Cfg.DevReturnLink {
			WriteJSON(w, http.StatusOK, map[string]any{
				"ok":          true,
				"devLoginLink": loginLink,
				"emailSent":   false,
				"emailError":  err.Error(),
			})
			return
		}
		WriteError(w, http.StatusInternalServerError, "email_send_error")
		return
	}

	resp := map[string]any{"ok": true}
	if s.Cfg.DevReturnLink {
		resp["devLoginLink"] = loginLink
	}
	resp["emailSent"] = true
	WriteJSON(w, http.StatusOK, resp)
}

func (s *Service) isAllowedRedirect(u string) bool {
	for _, p := range s.Cfg.AllowedRedirectPrefixes {
		if strings.HasPrefix(u, p) {
			return true
		}
	}
	return false
}

func appendToken(base, token string) string {
	sep := "?"
	if strings.Contains(base, "?") {
		sep = "&"
	}
	return base + sep + "token=" + token
}

func (s *Service) HandleConsumeLink(w http.ResponseWriter, r *http.Request) {
	rawToken := strings.TrimSpace(r.URL.Query().Get("token"))
	if rawToken == "" {
		WriteError(w, http.StatusBadRequest, "missing_token")
		return
	}

	tokenHash := HashToken(rawToken)
	now := time.Now()

	ctx := r.Context()
	var link models.MagicLink

	err := s.Repos.MagicLinks.FindOneAndUpdate(
		ctx,
		bson.M{
			"tokenHash":  tokenHash,
			"expiresAt":  bson.M{"$gt": now},
			"consumedAt": bson.M{"$exists": false},
		},
		bson.M{"$set": bson.M{"consumedAt": now}},
		options.FindOneAndUpdate().SetReturnDocument(options.After),
	).Decode(&link)
	if err != nil {
		WriteError(w, http.StatusBadRequest, "invalid_or_expired_link")
		return
	}

	var user models.User
	if err := s.Repos.Users.FindOne(ctx, bson.M{"_id": link.UserID}).Decode(&user); err != nil {
		WriteError(w, http.StatusInternalServerError, "user_not_found")
		return
	}

	jwtToken, err := s.JWT.Issue(user.ID.Hex())
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "token_issue_error")
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"token": jwtToken,
		"user":  user,
	})
}

func (s *Service) HandleCreateFeedback(w http.ResponseWriter, r *http.Request) {
	userIDHex, _ := r.Context().Value(ctxKeyUserID).(string)
	userID, err := primitive.ObjectIDFromHex(userIDHex)
	if err != nil {
		WriteError(w, http.StatusUnauthorized, "unauthorized")
		return
	}

	var body struct {
		Message string `json:"message"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		WriteError(w, http.StatusBadRequest, "invalid_json")
		return
	}

	msg := strings.TrimSpace(body.Message)
	if msg == "" {
		WriteError(w, http.StatusBadRequest, "empty_message")
		return
	}
	if len(msg) > 2000 {
		WriteError(w, http.StatusBadRequest, "message_too_long")
		return
	}

	ctx := r.Context()
	fb := models.Feedback{
		UserID:    userID,
		Message:   msg,
		CreatedAt: time.Now(),
	}
	res, err := s.Repos.Feedback.InsertOne(ctx, fb)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "persist_error")
		return
	}
	if oid, ok := res.InsertedID.(primitive.ObjectID); ok {
		fb.ID = oid
	}

	var user models.User
	_ = s.Repos.Users.FindOne(ctx, bson.M{"_id": userID}).Decode(&user)
	_ = s.Slack.PublishFeedback(ctx, user.Email, msg)

	WriteJSON(w, http.StatusOK, map[string]any{"ok": true, "feedback": fb})
}

func (s *Service) findOrCreateUser(ctx context.Context, email string) (models.User, error) {
	var user models.User
	err := s.Repos.Users.FindOne(ctx, bson.M{"email": email}).Decode(&user)
	if err == nil {
		return user, nil
	}
	if !errors.Is(err, mongo.ErrNoDocuments) {
		return models.User{}, err
	}

	user = models.User{Email: email, CreatedAt: time.Now()}
	res, err := s.Repos.Users.InsertOne(ctx, user)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			if err := s.Repos.Users.FindOne(ctx, bson.M{"email": email}).Decode(&user); err != nil {
				return models.User{}, err
			}
			return user, nil
		}
		return models.User{}, err
	}
	if oid, ok := res.InsertedID.(primitive.ObjectID); ok {
		user.ID = oid
	}
	return user, nil
}
