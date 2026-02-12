package slack

import (
	"context"
	"fmt"
	"log"
)

type MockClient struct {
	Messages []string
}

func NewMockClient() *MockClient {
	return &MockClient{Messages: []string{}}
}

func (c *MockClient) PublishFeedback(ctx context.Context, userEmail, message string) error {
	line := fmt.Sprintf("mock_slack_publish user=%s message=%s", userEmail, message)
	c.Messages = append(c.Messages, line)
	log.Print(line)
	return nil
}

