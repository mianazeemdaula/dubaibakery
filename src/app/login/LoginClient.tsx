"use client";

import { useState, useTransition } from "react";
import { login } from "./actions";

export default function LoginClient() {
    const [error, setError] = useState("");
    const [isPending, startTransition] = useTransition();

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");
        const formData = new FormData(e.currentTarget);

        startTransition(async () => {
            const result = await login(formData);
            if (result?.error) {
                setError(result.error);
            }
        });
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-header">
                    <span style={{ fontSize: "2rem" }}>🧁</span>
                    <h1>Dubai Bakery</h1>
                    <p>Sign in to continue</p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Username</label>
                        <input
                            type="text"
                            name="username"
                            className="form-input"
                            placeholder="Enter username"
                            autoComplete="username"
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            name="password"
                            className="form-input"
                            placeholder="Enter password"
                            autoComplete="current-password"
                            required
                        />
                    </div>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: "100%", justifyContent: "center", marginTop: "0.5rem" }}
                        disabled={isPending}
                    >
                        {isPending ? "Signing in..." : "Sign In"}
                    </button>
                </form>

                <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", textAlign: "center", marginTop: "1rem" }}>
                    Default: admin / admin
                </p>
            </div>
        </div>
    );
}
