export default function AboutPage() {
  return (
    <section className="about">
      <h2>About Gezellig Go</h2>

      <h3>Privacy</h3>
      <p>
        No accounts, no tracking, no ads and no backend. Your progress is
        stored only in this browser, and voice recordings never leave your
        device. The optional speech check uses your browser's Dutch speech
        recognition.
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
