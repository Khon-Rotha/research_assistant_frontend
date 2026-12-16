import { baseApi, clearCsrfToken, setCsrfToken } from "@/services/api/baseApi";
import type {
  AuthMessageResponse,
  AuthResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  UpdateProfileRequest,
  UserProfile,
} from "@/types/api";

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCurrentUser: builder.query<UserProfile, void>({
      query: () => "/auth/me",
      providesTags: ["Auth"],
    }),
    register: builder.mutation<AuthResponse, RegisterRequest>({
      query: (body) => ({
        url: "/auth/register",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          setCsrfToken(data.csrf_token);
          dispatch(
            authApi.util.upsertQueryData("getCurrentUser", undefined, data.user),
          );
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["Auth", "Research", "Report", "Source"],
    }),
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          setCsrfToken(data.csrf_token);
          dispatch(
            authApi.util.upsertQueryData("getCurrentUser", undefined, data.user),
          );
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["Auth", "Research", "Report", "Source"],
    }),
    refreshSession: builder.mutation<AuthResponse, void>({
      query: () => ({
        url: "/auth/refresh",
        method: "POST",
      }),
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          setCsrfToken(data.csrf_token);
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["Auth"],
    }),
    logout: builder.mutation<AuthMessageResponse, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          clearCsrfToken();
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),
    updateProfile: builder.mutation<UserProfile, UpdateProfileRequest>({
      query: (body) => ({
        url: "/users/me",
        method: "PATCH",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            authApi.util.upsertQueryData("getCurrentUser", undefined, data),
          );
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["Auth"],
    }),
    changePassword: builder.mutation<AuthMessageResponse, ChangePasswordRequest>({
      query: (body) => ({
        url: "/users/me/password",
        method: "POST",
        body,
      }),
    }),
    forgotPassword: builder.mutation<AuthMessageResponse, ForgotPasswordRequest>({
      query: (body) => ({
        url: "/auth/forgot-password",
        method: "POST",
        body,
      }),
    }),
    resetPassword: builder.mutation<AuthMessageResponse, ResetPasswordRequest>({
      query: (body) => ({
        url: "/auth/reset-password",
        method: "POST",
        body,
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetCurrentUserQuery,
  useRegisterMutation,
  useLoginMutation,
  useRefreshSessionMutation,
  useLogoutMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
