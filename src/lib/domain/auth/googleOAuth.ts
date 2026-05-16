export const GOOGLE_PROVIDER = "google";

export const GOOGLE_OAUTH_REDIRECT_PATH = "/auth/login/google";

export const GOOGLE_OAUTH_START_PATH = "/api/auth/google";

export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

export const GOOGLE_USERINFO_URL =
    "https://www.googleapis.com/oauth2/v2/userinfo";

export type GoogleTokenResponse = {
    access_token: string;
    token_type: string;
    expires_in: number;
    scope: string;
};

export type GoogleUserInfoResponse = {
    id: string;
    email: string;
    given_name?: string;
    family_name?: string;
};

export const getGoogleOAuthRedirectUri = (frontendUrl: string): string =>
    `${frontendUrl}${GOOGLE_OAUTH_REDIRECT_PATH}`;
