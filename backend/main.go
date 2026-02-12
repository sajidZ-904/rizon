package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"

	"rizon-backend/app"
	"rizon-backend/config"
	"rizon-backend/email"
	"rizon-backend/ratelimit"
	"rizon-backend/slack"
	store "rizon-backend/store/mongo"
)

func main() {
	cfg := config.Load()

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	mongoClient, err := mongo.Connect(ctx, options.Client().ApplyURI(cfg.MongoURI))
	if err != nil {
		log.Fatalf("mongo connect: %v", err)
	}
	defer func() {
		_ = mongoClient.Disconnect(context.Background())
	}()

	db := mongoClient.Database(cfg.MongoDB)
	repos := store.NewRepos(db)

	if err := store.EnsureIndexes(ctx, repos); err != nil {
		log.Fatalf("ensure indexes: %v", err)
	}

	var mailer email.Sender = email.NewMockSender()
	if email.IsConfigured(cfg.SMTPHost, cfg.SMTPFrom) {
		mailer = email.NewSMTPSender(email.SMTPSender{
			Host:     cfg.SMTPHost,
			Port:     cfg.SMTPPort,
			Username: cfg.SMTPUsername,
			Password: cfg.SMTPPassword,
			From:     cfg.SMTPFrom,
		})
	}

	svc := app.NewService(app.ServiceDeps{
		Cfg:     cfg,
		Repos:   repos,
		Slack:   slack.NewMockClient(),
		Email:   mailer,
		Limiter: ratelimit.NewFixedWindowLimiter(5, time.Hour),
	})

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", svc.HandleHealth)
	mux.HandleFunc("POST /v1/auth/request-link", svc.HandleRequestLink)
	mux.HandleFunc("GET /v1/auth/consume-link", svc.HandleConsumeLink)
	mux.Handle("POST /v1/feedback", svc.WithAuth(http.HandlerFunc(svc.HandleCreateFeedback)))

	server := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           app.WithCORS(app.WithRequestLogging(mux)),
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		log.Printf("listening on %s", server.Addr)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("listen: %v", err)
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = server.Shutdown(shutdownCtx)
}
