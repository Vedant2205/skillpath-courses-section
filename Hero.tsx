import * as React from "react"
import { addPropertyControls, ControlType } from "framer"

interface HeroProps {
    headline: string
    subtext: string
    buttonLabel: string
    accentColor: string
}

export default function Hero(props: HeroProps) {
    const { headline, subtext, buttonLabel, accentColor } = props

    return (
        <div
            style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "96px 24px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: 20,
            }}
        >
            <h1
                style={{
                    margin: 0,
                    fontSize: "clamp(32px, 5vw, 56px)",
                    fontWeight: 800,
                    color: "#16161a",
                    maxWidth: 720,
                }}
            >
                {headline}
            </h1>
            <p
                style={{
                    margin: 0,
                    fontSize: 18,
                    color: "#5c5c66",
                    maxWidth: 520,
                }}
            >
                {subtext}
            </p>
            <button
                style={{
                    marginTop: 12,
                    padding: "14px 28px",
                    borderRadius: 10,
                    border: "none",
                    background: accentColor,
                    color: "#fff",
                    fontSize: 16,
                    fontWeight: 700,
                    cursor: "pointer",
                }}
            >
                {buttonLabel}
            </button>
        </div>
    )
}

addPropertyControls(Hero, {
    headline: {
        type: ControlType.String,
        title: "Headline",
        defaultValue: "Learn skills that actually pay off",
    },
    subtext: {
        type: ControlType.String,
        title: "Subtext",
        defaultValue: "Practical courses taught by people who do the work, not just talk about it.",
    },
    buttonLabel: {
        type: ControlType.String,
        title: "Button Label",
        defaultValue: "Browse courses",
    },
    accentColor: {
        type: ControlType.Color,
        title: "Accent Color",
        defaultValue: "#6C5CE7",
    },
})
