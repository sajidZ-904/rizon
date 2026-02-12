package email

import (
	"context"
	"crypto/tls"
	"fmt"
	"net"
	"net/smtp"
)

type SMTPSender struct {
	Host     string
	Port     string
	Username string
	Password string
	From     string
}

func NewSMTPSender(cfg SMTPSender) *SMTPSender {
	return &cfg
}

func (s *SMTPSender) SendLoginLink(ctx context.Context, toEmail, loginLink string) error {
	addr := net.JoinHostPort(s.Host, s.Port)
	c, err := smtp.Dial(addr)
	if err != nil {
		return err
	}
	defer func() { _ = c.Close() }()

	_ = c.StartTLS(&tls.Config{ServerName: s.Host, MinVersion: tls.VersionTLS12})

	if s.Username != "" || s.Password != "" {
		auth := smtp.PlainAuth("", s.Username, s.Password, s.Host)
		if err := c.Auth(auth); err != nil {
			return err
		}
	}

	if err := c.Mail(s.From); err != nil {
		return err
	}
	if err := c.Rcpt(toEmail); err != nil {
		return err
	}

	w, err := c.Data()
	if err != nil {
		return err
	}
	defer func() { _ = w.Close() }()

	msg := fmt.Sprintf(
		"From: %s\r\nTo: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n%s\r\n",
		s.From,
		toEmail,
		Subject(),
		Body(loginLink),
	)

	_, err = w.Write([]byte(msg))
	return err
}

