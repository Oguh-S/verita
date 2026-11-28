import BrandMark from "@/components/brand-mark";
import Link from "next/link";

export default function ForgotPasswordPage() {
  return (
    <main className="authPage">
      <section className="authVisual">
        <Link href="/" className="authLogo">
          <BrandMark /><span className="brandWord">verita<span>.</span></span>
        </Link>

        <div className="authVisualContent">
          <span className="authEyebrow">WE'VE GOT YOU</span>

          <h1>
            A fresh start is just a step <span>away.</span>
          </h1>

          <p>
            Your account connects you to a community making meaningful
            change. Let's help you get back in.
          </p>
        </div>

        <div className="authVisualFooter">
          Transparent funding. Measurable impact.
        </div>
      </section>

      <section className="authFormSection">
        <div className="authFormWrapper">
          <Link href="/" className="authMobileLogo">
            <BrandMark /><span className="brandWord">verita<span>.</span></span>
          </Link>

          <span className="authEyebrow">ACCOUNT RECOVERY</span>

          <h2>Forgot password?</h2>

          <p className="authSubtitle">
            Enter the email address associated with your account. We'll help
            you reset your password.
          </p>

          <form className="authForm">
            <div className="authField">
              <label htmlFor="recoveryEmail">Email address</label>
              <input
                id="recoveryEmail"
                type="email"
                placeholder="you@example.com"
                required
              />
            </div>

            <button type="button" className="authSubmit">
              Send reset link
            </button>
          </form>

          <p className="authSwitch">
            Remember your password? <Link href="/login">Back to login</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
