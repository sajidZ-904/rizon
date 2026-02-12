package config

import (
	"os"
	"strings"
)

type Config struct {
	Port          string
	MongoURI      string
	MongoDB       string
	JWTSecret     string
	AppLinkBase   string
	DevReturnLink bool

	AllowedRedirectPrefixes []string

	SMTPHost     string
	SMTPPort     string
	SMTPUsername string
	SMTPPassword string
	SMTPFrom     string
}

func Load() Config {
	return Config{
		Port:          env("PORT", "8080"),
		MongoURI:      env("MONGODB_URI", "mongodb://localhost:27017"),
		MongoDB:       env("MONGODB_DB", "rizon"),
		JWTSecret:     env("JWT_SECRET", "dev-secret-change-me"),
		AppLinkBase:   env("APP_LINK_BASE", "rizon://auth"),
		DevReturnLink: envBool("DEV_RETURN_LINK", true),

		AllowedRedirectPrefixes: splitCSV(env("ALLOWED_REDIRECT_PREFIXES", "http://localhost,http://127.0.0.1,exp://,rizon://")),

		SMTPHost:     env("SMTP_HOST", ""),
		SMTPPort:     env("SMTP_PORT", "587"),
		SMTPUsername: env("SMTP_USERNAME", ""),
		SMTPPassword: env("SMTP_PASSWORD", ""),
		SMTPFrom:     env("SMTP_FROM", ""),
	}
}

func env(key, def string) string {
	v := strings.TrimSpace(os.Getenv(key))
	if v == "" {
		return def
	}
	return v
}

func envBool(key string, def bool) bool {
	v := strings.TrimSpace(strings.ToLower(os.Getenv(key)))
	if v == "" {
		return def
	}
	return v == "1" || v == "true" || v == "yes"
}

func splitCSV(s string) []string {
	if strings.TrimSpace(s) == "" {
		return nil
	}
	parts := strings.Split(s, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p == "" {
			continue
		}
		out = append(out, p)
	}
	return out
}
