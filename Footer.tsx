import * as React from "react"

const LINKS = [
    { label: "About", href: "#" },
    { label: "Courses", href: "#" },
    { label: "Contact", href: "#" },
]

export default function Footer() {
    return (
        <div
            style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "32px 24px",
                display: "flex",
                flexWrap: "wrap",
                gap: 16,
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: "1px solid #e9e9ee",
            }}
        >
            <span style={{ fontSize: 13, color: "#8a8a94" }}>
                © {new Date().getFullYear()} Skillpath. All rights reserved.
            </span>
            <div style={{ display: "flex", gap: 20 }}>
                {LINKS.map((link) => (
                    <a
                        key={link.label}
                        href={link.href}
                        style={{ fontSize: 13, color: "#5c5c66", textDecoration: "none" }}
                    >
                        {link.label}
                    </a>
                ))}
            </div>
        </div>
    )
}
