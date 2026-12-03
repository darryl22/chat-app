import React, { createContext, useContext } from "react";
// import type {Dispatch, SetStateAction } from "react"
import type { alertType, Notification, CurrentUser, Friend, FriendRequest } from '../TsAssets'
import type { friendRequestResponse, cancelFriendRequestResponse, acceptFriendRequestResponse } from "../TsResponseTypes";

interface MainContextInterface {
    loggedInState: boolean,
    // setLoggedInState: Dispatch<SetStateAction<boolean>>,
    setLoggedInState: (val: boolean) => void,
    currentUser: CurrentUser,
    // setCurrentUser: Dispatch<SetStateAction<string>>,
    setCurrentUser: (val: CurrentUser) => void,
    theme: string,
    setTheme: (val: string) => void,
    globalOpenModal: (setModalOpen: (val: boolean) => void) => void,
    globalCloseModal: (setModalOpen: (val: boolean) => void) => void,
    setShowProfileModal: (val: boolean) => void,
    showUserProfile: (userId: string) => void,
    currentOpenModalRef: React.RefObject<HTMLDivElement | null>
    AddAlert: (message: string, type: alertType) => void,
    setNotificationsList: (val: Notification[]) => void,
    sendFriendRequest: (receiverId: string, receiverName: string) => Promise<friendRequestResponse>,
    acceptFriendRequest: (id: string, name: string, requestId: string) => Promise<acceptFriendRequestResponse>,
    cancelFriendRequest: (requestId: string) => Promise<cancelFriendRequestResponse>
    friendRequestList: React.RefObject<Map<string, FriendRequest>>
    sentFriendRequestList: React.RefObject<Map<string, FriendRequest>>
    friendsObject: React.RefObject<Map<string, Friend>>
}

export const MainContext = createContext<MainContextInterface | undefined>(undefined)

export function getMainContext() {
    const context = useContext(MainContext)
    if(!context) {
        throw new Error('Context not available')
    }
    return context
}