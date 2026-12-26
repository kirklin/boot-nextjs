"use client";

import type { ComponentProps, FormEvent, ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "~/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Spinner } from "~/components/ui/spinner";
import { authClient } from "~/lib/auth/client";
import { Link, useRouter } from "~/lib/i18n/navigation";
import { cn } from "~/lib/utils";

const PROVIDERS = [
  { id: "google", name: "Google", icon: "i-[logos--google-icon]" },
  { id: "github", name: "GitHub", icon: "i-[simple-icons--github]" },
] as const;

type Provider = (typeof PROVIDERS)[number]["id"];
type FieldName = "name" | "email" | "password";

const MIN_PASSWORD_LENGTH = 8;

/** Sign-in and sign-up are one form, so nothing moves or fades when you switch between them. */
export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const t = useTranslations("Auth");
  const router = useRouter();
  const signingUp = mode === "sign-up";

  const [pending, setPending] = useState<"form" | Provider | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldName | "form", string>>>({});
  const pendingRef = useRef(false);

  // The page stays busy while the browser leaves for the dashboard or a
  // provider. Coming back with the Back button restores it as it was left.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => event.persisted && finish();
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // Nothing is disabled while waiting: a form that dims for a moment reads as a flicker.
  function begin(what: "form" | Provider) {
    if (pendingRef.current) {
      return false;
    }
    pendingRef.current = true;
    setPending(what);
    setErrors({});
    return true;
  }

  function finish() {
    pendingRef.current = false;
    setPending(null);
  }

  function check(input: HTMLInputElement) {
    const { valueMissing, typeMismatch } = input.validity;
    if (valueMissing) {
      return t(`${input.name as FieldName}Required`);
    }
    if (typeMismatch) {
      return t("emailInvalid");
    }
    if (input.name === "password" && signingUp && input.value.length < MIN_PASSWORD_LENGTH) {
      return t("passwordTooShort");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const inputs = [...event.currentTarget.querySelectorAll("input")];
    const problems = inputs.map(check);
    const first = problems.findIndex(Boolean);
    if (first >= 0) {
      setErrors(Object.fromEntries(inputs.map((input, i) => [input.name, problems[i]])));
      inputs[first].focus();
      return;
    }
    if (!begin("form")) {
      return;
    }

    const { name = "", email, password } = Object.fromEntries(inputs.map(input => [input.name, input.value]));
    const { error } = signingUp
      ? await authClient.signUp.email({ name, email, password })
      : await authClient.signIn.email({ email, password, callbackURL: "/dashboard" });

    if (error) {
      finish();
      if (error.code === "INVALID_EMAIL_OR_PASSWORD") {
        setErrors({ password: t("wrongCredentials") });
      } else if (error.code?.startsWith("USER_ALREADY_EXISTS")) {
        setErrors({ email: t("emailTaken") });
      } else {
        setErrors({ form: t(signingUp ? "signUpError" : "signInError") });
      }
    } else if (signingUp) {
      // signUp.email signs the user in too, so they land in the app like after signing in.
      router.push("/dashboard");
    }
  }

  // Providers are configured on the server (GITHUB_CLIENT_ID, GOOGLE_CLIENT_ID);
  // one that is not comes back as an error from the API.
  async function continueWith(provider: Provider) {
    if (!begin(provider)) {
      return;
    }
    const { error } = await authClient.signIn.social({ provider, callbackURL: "/dashboard" });
    if (error) {
      finish();
      setErrors({ form: t("providerNotConfigured") });
    }
  }

  const field = (name: FieldName) => ({
    name,
    error: errors[name],
    onInput: () => errors[name] && setErrors(current => ({ ...current, [name]: undefined })),
  });

  return (
    <div className="w-full">
      <h1 className="text-[1.75rem]/tight font-semibold tracking-[-0.02em] [&:lang(zh)]:tracking-normal">
        {t(signingUp ? "signUpTitle" : "signInTitle")}
      </h1>
      <p className="mt-2 text-[15px] text-muted-foreground">
        {t(signingUp ? "hasAccount" : "noAccount")}
        {" "}
        <Link href={signingUp ? "/sign-in" : "/sign-up"} className="font-medium text-link underline-offset-4 hover:underline">
          {t(signingUp ? "signIn" : "signUp")}
        </Link>
      </p>

      {/* method="post" keeps the password out of the URL if the form is sent before the page is interactive. */}
      <form method="post" noValidate onSubmit={submit} aria-busy={pending === "form"} className="mt-8 flex flex-col gap-5">
        {signingUp && (
          <AuthField {...field("name")} label={t("fullName")} type="text" autoComplete="name" />
        )}
        <AuthField {...field("email")} label={t("email")} type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" />
        <PasswordField
          {...field("password")}
          label={t("password")}
          hint={signingUp ? t("passwordHint") : undefined}
          autoComplete={signingUp ? "new-password" : "current-password"}
        />
        <Button type="submit" className="mt-1 h-11 w-full rounded-full text-[15px]">
          {pending === "form" ? <Spinner aria-label={t("loading")} /> : t(signingUp ? "createAccount" : "signIn")}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-[13px] text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        {t("or")}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {PROVIDERS.map(({ id, name, icon }) => (
          <Button key={id} variant="outline" className="h-11 gap-2 rounded-full text-[15px] shadow-none" onClick={() => continueWith(id)}>
            {pending === id ? <Spinner aria-label={t("loading")} /> : <span aria-hidden className={cn(icon, "size-4")} />}
            {name}
          </Button>
        ))}
      </div>

      <FieldError className="mt-4 text-center text-[13px]">{errors.form}</FieldError>

      {signingUp && (
        <p className="mt-6 text-center text-[13px]/5 text-balance text-muted-foreground">
          {t.rich("agreement", {
            terms: text => <LegalLink href="/terms-of-use">{text}</LegalLink>,
            privacy: text => <LegalLink href="/privacy-policy">{text}</LegalLink>,
          })}
        </p>
      )}
    </div>
  );
}

function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="text-foreground underline-offset-4 hover:underline">{children}</Link>;
}

interface AuthFieldProps extends ComponentProps<"input"> {
  name: FieldName;
  label: string;
  hint?: string;
  error?: string;
}

function AuthField({ name, label, hint, error, className, children, ...props }: AuthFieldProps) {
  return (
    <Field data-invalid={Boolean(error)} className="gap-2">
      <FieldLabel htmlFor={name} className="text-[13px] text-foreground">{label}</FieldLabel>
      <div className="relative">
        <Input
          id={name}
          name={name}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${name}-note` : undefined}
          className={cn(
            "h-11 rounded-full px-4.5 text-base text-foreground shadow-none focus-visible:border-brand focus-visible:ring-brand/20 md:text-[15px]",
            className,
          )}
          {...props}
        />
        {children}
      </div>
      {error
        ? <FieldError id={`${name}-note`} className="text-[13px]">{error}</FieldError>
        : hint && <FieldDescription id={`${name}-note`} className="text-[13px]">{hint}</FieldDescription>}
    </Field>
  );
}

function PasswordField(props: AuthFieldProps) {
  const t = useTranslations("Auth");
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <AuthField {...props} type={visible ? "text" : "password"} className="pr-12">
      <Button
        variant="ghost"
        size="icon"
        aria-label={t(visible ? "hidePassword" : "showPassword")}
        onClick={() => setVisible(!visible)}
        className="absolute top-1 right-1 rounded-full text-muted-foreground"
        type="button"
      >
        <Icon />
      </Button>
    </AuthField>
  );
}
