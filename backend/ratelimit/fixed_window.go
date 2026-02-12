package ratelimit

import "time"

type FixedWindowLimiter struct {
	Limit  int
	Window time.Duration

	mu    chan struct{}
	state map[string]fixedWindowState
}

type fixedWindowState struct {
	Count     int
	WindowEnd time.Time
}

func NewFixedWindowLimiter(limit int, window time.Duration) *FixedWindowLimiter {
	return &FixedWindowLimiter{
		Limit:  limit,
		Window: window,
		mu:     make(chan struct{}, 1),
		state:  map[string]fixedWindowState{},
	}
}

func (l *FixedWindowLimiter) Allow(key string) bool {
	l.mu <- struct{}{}
	defer func() { <-l.mu }()

	now := time.Now()
	st, ok := l.state[key]
	if !ok || now.After(st.WindowEnd) {
		l.state[key] = fixedWindowState{Count: 1, WindowEnd: now.Add(l.Window)}
		return true
	}
	if st.Count >= l.Limit {
		return false
	}
	st.Count++
	l.state[key] = st
	return true
}

