package slack

import "context"

type Client interface {
	PublishFeedback(ctx context.Context, userEmail, message string) error
}

