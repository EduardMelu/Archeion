# Synthetic fixture platform

Acme is invented. This platform exists to exercise Archeion across three repositories and shared Azure resources. Nothing is deployed, no Azure account is involved, and every value that looks like a credential is a placeholder.

Automated checks copy these test-only folders to a temporary directory and turn each one into a real Git repository; see [`e2e/platform.ts`](../../../e2e/platform.ts). These inputs are not part of the default viewer or product onboarding.
