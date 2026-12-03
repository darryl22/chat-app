export interface CurrentUser {
  username: string,
  userId: string,
  theme: string
}

export interface User {
  user: string,
  _id: string,
  dateJoined: string
}

export type chatType = "duo" | "group"

export interface Chat {
  chatName: string,
  _id: string,
  dateCreated: string,
  dateCreatedInMs: number,
  latestMessage: string,
  latestMessageMs: number,
  type: chatType
  members: string[]
}

export interface Member {
  _id: string,
  userId: string,
  userName: string,
  chatId: string,
  chatTitle: string,
  latestMessage: string,
  latestMessageMs: number,
  type: chatType
}

export interface MessageItem {
  _id: string,
  chatId: string,
  message: string,
  sender: string,
  senderName: string,
  dateAdded: string,
  dateAddedInMs: number,
  myUserId: string,
  messageType: string,
  replyMessage?: string,
  replyMessageMs?: number,
  replyId?: string,
  replyOriginDeleted?: boolean,
  replyOriginMessageType?: string,
  showReply?: (val: {show: boolean, message: string, replyMessageMs: number, replyId: string, replyOriginMessageType: string}) => void,
  messagesRef?: Map<string, HTMLDivElement>,
  jumpToReply?: (val: string | undefined, replyMessageMs: number) => void,
  fileName?: string,
  fileId?: string,
  fileSize?: number,
}

export interface loggedInUser {
  setLoginState: (val: boolean) => void,
  setCurrentUser: (val: CurrentUser) => void
}

 export interface Friend {
  _id: string,
  userId: string,
  friendId: string,
  friendName: string,
  dateCreated: string,
  dateCreatedInMs: number,
  chatId: string
}

export interface FriendRequest {
  _id: string,
  type: "friendRequest"
  senderId: string,
  senderName: string,
  receiverId: string,
  receiverName: string,
  sendDate: string,
  sendDateMs: string
}

export interface AcceptRequest {
  _id: string,
  requestId: string,
  type: "acceptRequest",
  senderId: string,
  senderName: string,
  receiverId: string,
  receiverName: string,
  acceptDate: string,
  acceptDateMs: string
}

export interface GameInvite {
  _id: string,
  type: "gameInvite",
  sender: string,
  senderId: string,
  gameName: string,
  gameId: string,
  sendDate: string,
  sendDateMs: string
}

export interface GroupInvite {
  _id: string,
  type: "groupInvite",
  sender: string,
  senderId: string,
  groupName: string,
  groupId: string,
  sendDate: string,
  sendDateMs: string
}

export interface Notification {
  _id: string,
  type: string,
  seen: boolean
  dateCreatedInMs: number
  data: FriendRequest | GameInvite | GroupInvite | AcceptRequest
}

// interface FriendObject {
//   [key: `friend-${string}`]: Friend
// }


export type alertType = "ERROR" | "SUCCESS"

export type rtcConnectionStatus = "new" | "connecting" | "connected" | "disconnected" | "failed" | "closed"

export type userRelationship = "friends" | "requestSent" | "requestReceived" | "none" | "self"