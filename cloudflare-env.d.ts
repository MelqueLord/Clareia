declare namespace Cloudflare {
  interface Env {
    VAPID_PUBLIC_KEY?: string;
    VAPID_PRIVATE_JWK?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
    BETTER_AUTH_SECRET?: string;
    BETTER_AUTH_URL?: string;
    AUTH_SIGNUP_ENABLED?: string;
    AUTH_SIGNUP_POLICY?: string;
    AUTH_SIGNUP_ALLOWED_EMAILS?: string;
    TRIAL_DURATION_DAYS?: string;
    TRIAL_ADMIN_EMAIL?: string;
    TRIAL_ADMIN_USER_ID?: string;
    PILOT_MAX_ACCOUNTS?: string;
    RESEND_API_KEY?: string;
    RESEND_FROM_EMAIL?: string;
    RESEND_REPLY_TO?: string;
    ASAAS_API_KEY?: string;
    ASAAS_ENVIRONMENT?: string;
    ASAAS_BILLING_ENABLED?: string;
    ASAAS_WEBHOOK_TOKEN?: string;
    ASAAS_RETURN_URL?: string;
    ASAAS_PF_PRICE_CENTS?: string;
    ASAAS_MEI_PRICE_CENTS?: string;
    META_PIXEL_ID?: string;
    META_CAPI_ACCESS_TOKEN?: string;
  }
}
