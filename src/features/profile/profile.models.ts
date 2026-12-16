/** Wire and display models for the account screen. */

export interface IProfile {
    id: string;
    /** E.164 phone number, e.g. `+989123456789`. */
    phone: string;
    /** Optional display name; omitted when empty. */
    nickName?: string;
    /** Optional avatar URL; omitted when empty. */
    avatar?: string;
}

export interface IProfileResponse {
    user: IProfile;
}

export interface IProfileUpdate {
    /** Empty string clears the display name. */
    nickName?: string;
    /** Optional avatar URL; empty string clears it. */
    avatar?: string;
}

export interface IWalletSummary {
    /** Balance in Toman. */
    balance: number;
}

export interface IPlusMembership {
    statusLabel: string;
    title: string;
    description: string;
}

export interface IProfileMenuItem {
    id: string;
    label: string;
    /** Target route when live; omitted for upcoming features. */
    href?: string;
    /** Marks an unimplemented entry shown as a coming-soon row. */
    comingSoon?: boolean;
    /** Design asset served from `/public`. */
    icon: string;
    /** Intrinsic icon box from the design. */
    iconClassName: string;
}
