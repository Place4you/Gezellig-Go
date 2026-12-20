export default function AboutPage() {
  return (
    <section className="about">
      <h2>About Gezellig Go</h2>

      <h3>Privacy</h3>
      <p>
        No tracking, no ads. By default your progress is stored only in this
        browser and nothing is sent anywhere. Voice recordings never leave your
        device, with or without an account.
      </p>

      <h3>Optional accounts and sync</h3>
      <p>
        You can use the whole app as a guest. If you choose to create an
        account, your email address and a hashed password are stored, and your
        progress JSON syncs over HTTPS to the app&apos;s database so it follows
        you to another device. The session lives in an HttpOnly cookie; auth
        tokens are never kept in localStorage. Logging out keeps a local copy of
        your progress on this device. The Emergency sheet and offline lessons
        never require an account.
      </p>
      <p>
        <a href="#/profile">Open Profile and sync</a>
      </p>

      <h3>Speech check</h3>
      <p>
        The optional 0-10 speech check uses your browser&apos;s Dutch speech
        recognition. Availability varies by browser, and the browser vendor&apos;s
        speech service may process your audio outside this device. The app
        itself uploads nothing; your Record-and-replay recording stays local.
      </p>

      <h3>Credits</h3>
      <p>
        Built with React, Vite and TypeScript. Dutch audio is generated with
        the free edge-tts tool using the Microsoft Edge TTS voice
        nl-NL-ColetteNeural. Dutch content is a draft until a native speaker
        reviews it.
      </p>

      <h3>Licences</h3>
      <p>
        The app licence has not been chosen yet. Third-party packages keep
        their own licences. The synthetic audio voice comes from Microsoft Edge
        TTS, and its redistribution terms are still being reviewed.
      </p>

      <h3>Disclaimer</h3>
      <p>
        This app helps you practise Dutch. It is not medical or legal advice.
        In an emergency in the Netherlands, call 112.
      </p>
    </section>
  )
}
