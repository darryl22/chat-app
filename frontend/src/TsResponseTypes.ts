import type { alertType, FriendRequest, User, userRelationship, Notification, Friend } from "./TsAssets"

export interface getProfileResponse {
    status: alertType,
    message: string,
    user?: User
}

export interface friendRequestResponse {
    status: alertType,
    message: string,
    request?: FriendRequest,
    notification?: Notification
}

export interface searchUsersResponse {
    status: alertType,
    massage: string,
    results: User[]
}

export interface userSearchResult {
    user: User,
    relationship: userRelationship,
    friendRequestId: string,
    chatId: string
}

export interface acceptFriendRequestResponse {
    status: alertType,
    message: string,
    notification?: Notification,
    friend: Friend
}

export interface cancelFriendRequestResponse {
    status: alertType,
    message: string
}