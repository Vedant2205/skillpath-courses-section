import * as React from "react"
import { useState, useEffect, useCallback, useRef } from "react"
import { addPropertyControls, ControlType } from "framer"

/**
 * Skillpath — Courses Section
 * ----------------------------------------------------------------
 * A Framer code component. Fetches course data + a country code from
 * a flaky external API (~1/3 of requests 404 or 500 on purpose) and
 * renders a responsive grid of course cards priced in the right
 * currency.
 *
 * Design decisions worth flagging up front (the ones I'd get asked
 * about on a call):
 *
 * 1. The two API calls are independent and fetched in parallel. They
 *    are NOT allowed to fail together — courses failing is fatal to
 *    the section (nothing to show), but country failing is NOT: we
 *    still have courses, so we fall back to USD and say so, instead
 *    of blanking the whole section over a secondary signal.
 *
 * 2. Loading/error/empty are three genuinely different states, not
 *    one "something's wrong" state. A learner in India seeing
 *    "no courses match" when the real problem is a dead server would
 *    be misleading, so they're kept separate.
 *
 * 3. Currency math: pricePaise and priceUsdCents are both minor units
 *    (paise, cents). Divide by 100 before formatting, don't print the
 *    raw integer.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Course {
    courseName: string
    courseCode: string
    description: string
    mainCategory: string
    shortCourse: string
    courseType: string
    pricePaise: number
    priceUsdCents: number
    mangoId: string
    refundable: boolean
}

type CountryCode = "IN" | "US"

type FetchState<T> = {
    data: T | null
    loading: boolean
    error: boolean
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const BASE_URL = "https://syncsphere-hiv6.onrender.com"
const COURSES_ENDPOINT = `${BASE_URL}/assignment/course-data`
const COUNTRY_ENDPOINT = `${BASE_URL}/assignment/country-code`

// Scoped once into <head> so multiple instances of this component on
// one page don't fight over class names, and so we get real CSS media
// queries (a plain inline `style` prop can't express breakpoints).
const GRID_STYLE_ID = "skillpath-courses-grid-styles"
const GRID_CSS = `
.skillpath-courses-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 24px;
    width: 100%;
    box-sizing: border-box;
}
@media (max-width: 1024px) {
    .skillpath-courses-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 640px) {
    .skillpath-courses-grid { grid-template-columns: 1fr; }
}
.skillpath-course-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 20px;
    border-radius: 14px;
    background: #ffffff;
    border: 1px solid #e9e9ee;
    box-sizing: border-box;
    min-width: 0; /* prevents grid children from overflowing on long words */
}
.skillpath-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis;
}
.skillpath-skeleton {
    animation: skillpath-pulse 1.3s ease-in-out infinite;
    background: #eceef2;
    border-radius: 6px;
}
@keyframes skillpath-pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
}
`

function useInjectGridStyles() {
    useEffect(() => {
        if (document.getElementById(GRID_STYLE_ID)) return
        const styleTag = document.createElement("style")
        styleTag.id = GRID_STYLE_ID
        styleTag.textContent = GRID_CSS
        document.head.appendChild(styleTag)
    }, [])
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * pricePaise / priceUsdCents are minor units. 199900 paise is ₹1,999,
 * not ₹1,99,900 — divide by 100 before formatting, every time.
 */
function formatPrice(course: Course, country: CountryCode): string {
    if (country === "IN") {
        const rupees = course.pricePaise / 100
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(rupees)
    }
    const dollars = course.priceUsdCents / 100
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
    }).format(dollars)
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
    const res = await fetch(url, { method: "GET", signal })
    if (!res.ok) {
        // Covers the on-purpose 404s and 500s. We don't try to parse a
        // body here — a non-2xx from this API isn't guaranteed to have
        // useful JSON, and the caller only needs to know "it failed".
        throw new Error(`Request failed: ${res.status}`)
    }
    return res.json()
}

// ---------------------------------------------------------------------------
// Subcomponents
// ---------------------------------------------------------------------------

function SkeletonCard() {
    return (
        <div className="skillpath-course-card">
            <div className="skillpath-skeleton" style={{ height: 18, width: "70%" }} />
            <div className="skillpath-skeleton" style={{ height: 14, width: "100%" }} />
            <div className="skillpath-skeleton" style={{ height: 14, width: "85%" }} />
            <div className="skillpath-skeleton" style={{ height: 20, width: "40%", marginTop: 8 }} />
        </div>
    )
}

function CourseCard({
    course,
    country,
    accentColor,
}: {
    course: Course
    country: CountryCode
    accentColor: string
}) {
    return (
        <div className="skillpath-course-card">
            <div
                style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: accentColor,
                    textTransform: "uppercase",
                    letterSpacing: 0.4,
                }}
            >
                {course.mainCategory}
            </div>

            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#16161a" }}>
                {course.courseName}
            </h3>

            <p
                className="skillpath-clamp-2"
                style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: "#5c5c66" }}
            >
                {course.description}
            </p>

            <div
                style={{
                    marginTop: "auto",
                    paddingTop: 12,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                }}
            >
                <span style={{ fontSize: 18, fontWeight: 700, color: "#16161a" }}>
                    {formatPrice(course, country)}
                </span>
                {course.refundable && (
                    <span
                        style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: "4px 8px",
                            borderRadius: 999,
                            background: "#eafaf0",
                            color: "#1a8f4e",
                        }}
                    >
                        Refundable
                    </span>
                )}
            </div>
        </div>
    )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface CoursesSectionProps {
    sectionTitle: string
    accentColor: string
}

export default function CoursesSection(props: CoursesSectionProps) {
    const { sectionTitle, accentColor } = props

    useInjectGridStyles()

    const [coursesState, setCoursesState] = useState<FetchState<Course[]>>({
        data: null,
        loading: true,
        error: false,
    })
    const [countryState, setCountryState] = useState<FetchState<CountryCode>>({
        data: null,
        loading: true,
        error: false,
    })

    // Bumping this re-runs the effect below — that's the retry button.
    const [attempt, setAttempt] = useState(0)
    const abortRef = useRef<AbortController | null>(null)

    const loadData = useCallback(() => {
        // Cancel any in-flight request from a previous attempt before
        // starting a new one, so a slow old response can't overwrite a
        // newer one.
        abortRef.current?.abort()
        const controller = new AbortController()
        abortRef.current = controller

        setCoursesState({ data: null, loading: true, error: false })
        setCountryState({ data: null, loading: true, error: false })

        fetchJson<Course[]>(COURSES_ENDPOINT, controller.signal)
            .then((data) => setCoursesState({ data, loading: false, error: false }))
            .catch((err) => {
                if (err.name === "AbortError") return
                setCoursesState({ data: null, loading: false, error: true })
            })

        fetchJson<{ country_code: CountryCode }>(COUNTRY_ENDPOINT, controller.signal)
            .then((data) =>
                setCountryState({ data: data.country_code, loading: false, error: false })
            )
            .catch((err) => {
                if (err.name === "AbortError") return
                // Country failing is NOT fatal — courses can still render,
                // priced in a fallback currency. See fallback logic below.
                setCountryState({ data: null, loading: false, error: true })
            })
    }, [])

    useEffect(() => {
        loadData()
        return () => abortRef.current?.abort()
    }, [loadData, attempt])

    const retry = () => setAttempt((n) => n + 1)

    // ---- Render states ----------------------------------------------------

    const isLoading = coursesState.loading || countryState.loading

    if (isLoading) {
        return (
            <Section title={sectionTitle} accentColor={accentColor}>
                <div className="skillpath-courses-grid">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <SkeletonCard key={i} />
                    ))}
                </div>
            </Section>
        )
    }

    // Courses are the load-bearing call. If they failed, there is
    // nothing to show — this is the one state that's a hard error,
    // regardless of how the country call went.
    if (coursesState.error || !coursesState.data) {
        return (
            <Section title={sectionTitle} accentColor={accentColor}>
                <EmptyOrError
                    heading="Couldn't load courses"
                    body="The course catalog didn't respond. This API fails intentionally sometimes — try again."
                    onRetry={retry}
                    accentColor={accentColor}
                />
            </Section>
        )
    }

    if (coursesState.data.length === 0) {
        return (
            <Section title={sectionTitle} accentColor={accentColor}>
                <EmptyOrError
                    heading="No courses available right now"
                    body="Check back shortly — new courses are added regularly."
                    accentColor={accentColor}
                />
            </Section>
        )
    }

    // Country failed but courses didn't: don't block the section over a
    // secondary signal. Fall back to USD (a safe, globally-legible
    // default) and say so quietly instead of guessing silently.
    const country: CountryCode = countryState.data ?? "US"
    const usingFallbackCurrency = countryState.error

    return (
        <Section title={sectionTitle} accentColor={accentColor}>
            {usingFallbackCurrency && (
                <p style={{ margin: "0 0 16px", fontSize: 13, color: "#8a8a94" }}>
                    Couldn't detect your region — showing prices in USD.
                </p>
            )}
            <div className="skillpath-courses-grid">
                {coursesState.data.map((course) => (
                    <CourseCard
                        key={course.mangoId}
                        course={course}
                        country={country}
                        accentColor={accentColor}
                    />
                ))}
            </div>
        </Section>
    )
}

function Section({
    title,
    accentColor,
    children,
}: {
    title: string
    accentColor: string
    children: React.ReactNode
}) {
    return (
        <div style={{ width: "100%", padding: "48px 24px", boxSizing: "border-box" }}>
            <h2
                style={{
                    margin: "0 0 24px",
                    fontSize: 28,
                    fontWeight: 800,
                    color: "#16161a",
                    borderLeft: `4px solid ${accentColor}`,
                    paddingLeft: 12,
                }}
            >
                {title}
            </h2>
            {children}
        </div>
    )
}

function EmptyOrError({
    heading,
    body,
    onRetry,
    accentColor,
}: {
    heading: string
    body: string
    onRetry?: () => void
    accentColor: string
}) {
    return (
        <div
            style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 8,
                padding: 32,
                borderRadius: 14,
                background: "#f7f7f9",
                border: "1px solid #e9e9ee",
            }}
        >
            <strong style={{ fontSize: 16, color: "#16161a" }}>{heading}</strong>
            <span style={{ fontSize: 14, color: "#5c5c66" }}>{body}</span>
            {onRetry && (
                <button
                    onClick={onRetry}
                    style={{
                        marginTop: 8,
                        padding: "8px 16px",
                        borderRadius: 8,
                        border: "none",
                        background: accentColor,
                        color: "#fff",
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: "pointer",
                    }}
                >
                    Retry
                </button>
            )}
        </div>
    )
}

// ---------------------------------------------------------------------------
// Property controls — the two designer-facing knobs.
// Chosen because they're the two things a non-technical teammate would
// actually ask to change without opening the code: the heading copy,
// and the brand accent color used on the category label / border / badges.
// ---------------------------------------------------------------------------

addPropertyControls(CoursesSection, {
    sectionTitle: {
        type: ControlType.String,
        title: "Section Title",
        defaultValue: "Explore our courses",
    },
    accentColor: {
        type: ControlType.Color,
        title: "Accent Color",
        defaultValue: "#6C5CE7",
    },
})
