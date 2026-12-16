/** User-facing copy for the auth flows. */
export const AUTH_COPY = {
    genericError: 'مشکلی پیش آمد. لطفاً دوباره تلاش کنید.',
    invalidCredentials: 'شماره همراه یا کلمه عبور صحیح نیست.',
    invalidOtp: 'کد وارد شده صحیح نیست یا منقضی شده است.',
    validationError: 'اطلاعات وارد شده معتبر نیست.',
    phoneAlreadyRegistered: 'این شماره قبلاً ثبت‌نام شده است.',
    rateLimited: 'تعداد تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.',
    sessionExpired: 'نشست شما منقضی شده است. دوباره وارد شوید.',
    smsUnavailable: 'ارسال پیامک موقتاً در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.',
} as const;
