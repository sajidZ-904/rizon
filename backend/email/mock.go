package email

import (
	"context"
	"fmt"
	"log"
)

type MockSender struct{}

func NewMockSender() *MockSender {
	return &MockSender{}
}

func (s *MockSender) SendLoginLink(ctx context.Context, toEmail, loginLink string) error {
	log.Printf("mock email to=%s login_link=%s", toEmail, loginLink)
	return nil
}

func IsConfigured(host, from string) bool {
	return host != "" && from != ""
}

func Subject() string {
	return "Your login link"
}

func Body(link string) string {
	return fmt.Sprintf("Click this link to log in:\n\n%s\n\nThis link expires soon and can be used only once.", link)
}

