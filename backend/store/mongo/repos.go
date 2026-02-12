package mongo

import "go.mongodb.org/mongo-driver/mongo"

type Repos struct {
	Users      *mongo.Collection
	MagicLinks *mongo.Collection
	Feedback   *mongo.Collection
}

func NewRepos(db *mongo.Database) Repos {
	return Repos{
		Users:      db.Collection("users"),
		MagicLinks: db.Collection("magic_links"),
		Feedback:   db.Collection("feedback"),
	}
}

