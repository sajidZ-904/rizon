package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type User struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Email     string             `bson:"email" json:"email"`
	CreatedAt time.Time          `bson:"createdAt" json:"createdAt"`
}

type MagicLink struct {
	ID         primitive.ObjectID `bson:"_id,omitempty"`
	UserID     primitive.ObjectID `bson:"userId"`
	Email      string             `bson:"email"`
	TokenHash  string             `bson:"tokenHash"`
	ExpiresAt  time.Time          `bson:"expiresAt"`
	ConsumedAt *time.Time         `bson:"consumedAt,omitempty"`
	CreatedAt  time.Time          `bson:"createdAt"`
	RequestIP  string             `bson:"requestIp"`
	UserAgent  string             `bson:"userAgent"`
	RequestKey string             `bson:"requestKey"`
}

type Feedback struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	UserID    primitive.ObjectID `bson:"userId" json:"userId"`
	Message   string             `bson:"message" json:"message"`
	CreatedAt time.Time          `bson:"createdAt" json:"createdAt"`
}

