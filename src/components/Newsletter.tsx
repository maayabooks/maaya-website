import { useState, type FormEvent } from 'react'

export function Newsletter() {
  const [submitted, setSubmitted] = useState(false)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.currentTarget.reset()
    setSubmitted(true)
  }

  return <section id="shop-newsletter" className="home-newsletter home-section" aria-labelledby="newsletter-title">
    <div>
      <h2 id="newsletter-title">The Margin newsletter</h2>
      <p id="newsletter-promise">New arrivals and reading recommendations, once a month.</p>
    </div>
    <form onSubmit={submit}>
      <label htmlFor="newsletter-email">Email address</label>
      <div className="newsletter-fields">
        <input id="newsletter-email" type="email" name="email" autoComplete="email" required aria-describedby="newsletter-promise" onChange={() => setSubmitted(false)} />
        <button className="home-button" type="submit">Sign up</button>
      </div>
      <p className="newsletter-status" role="status">{submitted ? 'Thanks! Your signup succeeded in this preview.' : ''}</p>
    </form>
  </section>
}
