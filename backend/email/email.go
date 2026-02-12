package email

import "context"

type Sender interface {
	SendLoginLink(ctx context.Context, toEmail, loginLink string) error
}

