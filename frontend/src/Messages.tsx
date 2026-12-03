import React, { useEffect, useLayoutEffect, useState, useRef } from "react"
import './App.css'
import Message from "./components/Message"
import { socket } from "./socket"
import { useNavigate } from "react-router-dom";
// import closeLight from "./assets/closelight.png"
import close from "./assets/logos/close.png"
import search from "./assets/logos/search.svg"
import searchLight from "./assets/logos/searchLight.svg"
import options from "./assets/logos/options.svg"
import attachment from "./assets/logos/attachment.svg"
import filePdf from "./assets/logos/filePdf.svg"
import phone from "./assets/logos/phone.svg"
import phoneLight from "./assets/logos/phoneLight.svg"
import video from "./assets/logos/video.svg"
import audio from "./assets/logos/audio.svg"
import arrowLeft from "./assets/logos/arrowLeft.svg"
import windowedLight from "./assets/logos/windowedLight.svg"
import fullscreenLight from "./assets/logos/fullscreenLight.svg"

// import { dateToTimePassed } from "./utilityFunctions";
import { getMainContext } from './context/MainContext'
import type { User, Chat, Member, MessageItem, rtcConnectionStatus, FriendRequest, chatType, userRelationship } from "./TsAssets";
import type { searchUsersResponse, userSearchResult } from "./TsResponseTypes";

function Messages() {
  const navigate = useNavigate()
  const {
    currentUser,
    loggedInState,
    friendsObject,
    friendRequestList,
    sentFriendRequestList,
    sendFriendRequest,
    acceptFriendRequest,
    cancelFriendRequest,
    globalOpenModal,
    globalCloseModal,
    showUserProfile,
    currentOpenModalRef
  } = getMainContext()
  const [message, setMessage] = useState('')
  const [fileCaption, setFileCaption] = useState("")
  const [messageList, setMessageList] = useState<MessageItem[]>([])
  const [moreChats, setMoreChats] = useState(false)
  const [openSearch, setOpenSearch] = useState(false)
  const [openAttachmentsModal, setOpenAttachmentsModal] = useState(false)
  const [file, setFile] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [searchUserInput, setSearchUserInput] = useState('')
  const [currentChat, setCurrentChat] = useState<Chat>({
    chatName: "",
    _id: "",
    dateCreated: "",
    dateCreatedInMs: 0,
    latestMessage: "",
    latestMessageMs: 0,
    type: "duo",
    members: []
  })
  const [chats, setChats] = useState<Member[]>([])
  const messageListRef = useRef<Member[]>([])

  const [userSearchResults, setUserSearchResults] = useState<userSearchResult[]>([])
  const [showReplyBox, setShowReplyBox] = useState({
    show: false,
    message: "",
    replyMessageMs: 0,
    replyId: "",
    replyOriginMessageType: ""
  })
  //call state
  const webRtcCall = useRef<RTCPeerConnection | null>(null)
  // const webRtcCallController = useRef<AbortController | null>(null)
  // const webRtcCallSignal = useRef<AbortSignal | null>(null)
  const iceCandidateQueue = useRef<RTCIceCandidateInit[]>([])
  const [callConnectionStatus, setCallConnectionStatus] = useState<rtcConnectionStatus>("new")
  const [incomingCallUsers, setIncomingCallUsers] = useState<string[]>([])
  const [callSender, setCallSender] = useState(false)
  const [showCallDiv, setShowCallDiv] = useState(false)
  const [callFullscreen, setCallFullscreen] = useState(false)
  const [isVideoCall, setIsVideoCall] = useState(false)
  const videoCallRef = useRef<HTMLVideoElement | null>(null)
  const audioCallRef = useRef<HTMLAudioElement | null>(null)
  const videoCallRefLocal = useRef<HTMLVideoElement | null>(null)
  // const audioCallRefLocal = useRef<HTMLAudioElement | null>(null)
  const [callStream, setCallStream] = useState<MediaStream | null>(null)
  // const [callStreamRemote, setCallStreamRemote] = useState<MediaStream | null>(null)

  const messagesDivBottom = useRef<HTMLDivElement>(null)
  // const friendsObject = useRef<Map<string, Friend>>(new Map())
  const currentCursor = useRef(null)
  const currentCursorMs = useRef(0)
  const messagesRef = useRef<Map<string, HTMLDivElement>>(new Map())

  const searchUsersModalStyle: React.CSSProperties = {
    opacity: openSearch ? 1 : 0,
    pointerEvents: openSearch ? "auto" : "none"
  }

  const attachmentsModalStyle: React.CSSProperties = {
    opacity: openAttachmentsModal ? 1 : 0,
    pointerEvents: openAttachmentsModal ? "auto" : "none"
  }

  // useLayoutEffect lets the scrollTop value be set after currentChat state is loaded
  useLayoutEffect(() => {
    if (messagesDivBottom.current) {
      messagesDivBottom.current.scrollTop = messagesDivBottom.current.scrollHeight
    }
  }, [currentChat])

  useLayoutEffect(() => {
    console.log(file.length)
    if (file.length === 0) {
      // setOpenAttachmentsModal(false)
      globalCloseModal(setOpenAttachmentsModal)
      setFileCaption("")
    }
  }, [file])

  useEffect(() => {
    if (loggedInState === false) {
      console.log("logout", loggedInState)
      navigate("/login")
    }
    // let idVal = ""
    async function getUser(): Promise<void> {
      try {
        let res = await fetch("/api/messagesData", {
          credentials: "include",
          // ngrok header to skip interstitial tunnel warning page
          // headers: { 'ngrok-skip-browser-warning': 'true' },
          headers: { 'Bypass-Tunnel-Reminder': 'true' }
        })
        let data = await res.json()
        if (data.status === "ERROR") {
          console.log(data)
        }
        if (data.user) {
          // setUsers(data.users)
          // chats represent the members list
          setChats([...data.chats])
          messageListRef.current = data.chats
          // idVal = data.user._id
        }
      } catch (error) {
        console.log(error)
      }
    }

    async function newFriendRequest(requestData: FriendRequest) {
      console.log(requestData)
    }

    async function socketUpdateMessage(messageList: MessageItem[]) {
      try {
        console.log("message notification", messageList)
        setMessageList(prev => {
          return [...prev, ...messageList]
        })
        let swapIndex = 0
        let toTop: Member | null = null
        let lastMessage = messageList[messageList.length - 1]
        messageListRef.current.forEach((prevItem: Member, index) => {
          if (prevItem.chatId === lastMessage.chatId) {
            swapIndex = index
            toTop = { ...prevItem, latestMessage: lastMessage.message }
            return { ...prevItem, latestMessage: lastMessage.message }
          }
          return prevItem
        })

        messageListRef.current.splice(swapIndex, 1)
        if (toTop) {
          messageListRef.current.unshift(toTop)
        }
        //was previously working without setChats except in new conversation, check cause
        //update: setting messageListRef caused rerender because of shared reference with chat array
        setChats([...messageListRef.current])
      } catch (error) {
        console.log(error)
      }
    }
    // call receiver
    async function webrtcOfferReceiver(users: string[], offer: RTCSessionDescriptionInit, withvideo: boolean) {
      try {
        console.log("incoming call", webRtcCall.current?.signalingState)
        if (webRtcCall.current?.signalingState === "stable") {
          console.log("ignore offer")
          return
        }
        setShowCallDiv(true)
        setCallFullscreen(false)
        setIsVideoCall(withvideo)
        setCallSender(false)
        setIncomingCallUsers(users)
        if (!webRtcCall.current) {
          navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
            video: withvideo
          })
            .then(async stream => {
              setCallStream(stream)
              if (videoCallRefLocal.current && withvideo) {
                videoCallRefLocal.current.srcObject = stream
              }
              console.log("new rtc connection")
              const peerConfiguration = {
                iceServers: [
                  { urls: 'stun:stun.l.google.com:19302' },
                  { urls: 'stun:stun.cloudflare.com:3478' }
                ]
              }
              webRtcCall.current = new RTCPeerConnection(peerConfiguration)
              stream.getTracks().forEach(track => {
                webRtcCall.current?.addTrack(track, stream)
              })
              webRtcCall.current.addEventListener("icecandidate", event => {
                // console.log("new ice candidate", event)
                socket.emit("newicecandidate", currentChat.members, event.candidate)
              })

              webRtcCall.current.addEventListener("connectionstatechange", event => {
                console.log("connection state update", event)
                if (webRtcCall.current) {
                  setCallConnectionStatus(webRtcCall.current.connectionState)
                }
                if (webRtcCall.current?.connectionState === "connected") {
                  console.log("call connected", webRtcCall.current?.connectionState)
                }
              })

              webRtcCall.current.addEventListener("track", async event => {
                const [remoteStream] = event.streams
                if (videoCallRef.current && withvideo) {
                  videoCallRef.current.srcObject = remoteStream
                }
              })

              await webRtcCall.current.setRemoteDescription(new RTCSessionDescription(offer))
              console.log("queued candidates", iceCandidateQueue.current)
              iceCandidateQueue.current.forEach(candidate => {
                webRtcCall.current?.addIceCandidate(candidate)
              })
              const answer = await webRtcCall.current.createAnswer()
              await webRtcCall.current.setLocalDescription(answer)
              socket.emit("webrtcanswer", users, answer)
            })
        }
      } catch (error) {
        console.log(error)
      }
    }

    async function webrtcAnswerReceiver(answer: RTCSessionDescriptionInit) {
      try {
        console.log("answer received", webRtcCall.current?.signalingState)
        if (webRtcCall.current?.signalingState === "stable") {
          console.log("ignore answer 1")
          return
        }
        if (webRtcCall.current?.signalingState !== "have-local-offer") {
          console.log("ignore answer")
          return
        }

        const remoteDesc = new RTCSessionDescription(answer)
        await webRtcCall.current?.setRemoteDescription(remoteDesc)
        console.log("set remote desc", webRtcCall.current?.signalingState)
        console.log("queued candidates", iceCandidateQueue.current)
        iceCandidateQueue.current.forEach(candidate => {
          webRtcCall.current?.addIceCandidate(candidate)
        })
      } catch (error) {
        console.log(error)
      }
    }

    async function newIceCandidateReceiver(candidate: RTCIceCandidateInit) {
      try {
        if (candidate) {
          try {
            if (webRtcCall.current?.remoteDescription) {
              await webRtcCall.current?.addIceCandidate(candidate)
            }
            else {
              //push to candidate queue in case remote description not yet set
              console.log("push to cadidate queue")
              iceCandidateQueue.current.push(candidate)
            }
          } catch (error) {
            console.log("candidate error", error)
          }
        }
      } catch (error) {
        console.log(error)
      }
    }

    async function declineCallReceiver() {
      console.log("call declined")
      endCall()
    }

    getUser()
      .then(() => {
        socket.connect()
        // socket.on("connect", connectSocket)
        // socket.on("connect_error", connectSocketError)
        socket.on("updatemessage", socketUpdateMessage)
        socket.on("webrtcofferreceiver", webrtcOfferReceiver)
        socket.on("webrtcanswerreceiver", webrtcAnswerReceiver)
        socket.on("declinecallreceiver", declineCallReceiver)
        socket.on("newicecandidatereceiver", newIceCandidateReceiver)
        socket.on("newFriendRequest", newFriendRequest)
      })
      .catch(error => {
        console.log(error)
        // navigate("/login")
      })
    return () => {
      console.log("disconnect")
      // socket.off("connect", connectSocket)
      // socket.off("connect_error", connectSocketError)
      socket.off("updatemessage", socketUpdateMessage)
      socket.off("webrtcofferreceiver", webrtcOfferReceiver)
      socket.off("webrtcanswerreceiver", webrtcAnswerReceiver)
      socket.off("declinecallreceiver", declineCallReceiver)
      socket.off("newicecandidatereceiver", newIceCandidateReceiver)
      socket.off("newFriendRequest", newFriendRequest)
    }
  }, [])

  function clearCurrentChat() {
    setCurrentChat({
      chatName: "",
      _id: "",
      dateCreated: "",
      dateCreatedInMs: 0,
      latestMessage: "",
      latestMessageMs: 0,
      type: "duo",
      members: []
    })
    currentCursor.current = null
    currentCursorMs.current = 0
    setMessageList([])
    setMoreChats(false)
  }

  function updateMessageInput(e: React.InputEvent<HTMLInputElement>) {
    let input = e.target as HTMLInputElement
    setMessage(input.value)
  }

  function updateFileCaption(e: React.InputEvent<HTMLInputElement>) {
    let input = e.target as HTMLInputElement
    setFileCaption(input.value)
  }

  async function sendMessage() {
    try {
      console.log(currentChat)
      if (message === "") {
        return
      }
      if (currentChat.type === "duo" && !currentChat.members[1]) {
        console.log("missing member id in duo chat")
        return
      }

      let currentChatId = currentChat._id

      if (currentChat._id === "none" || currentChat._id === "new" || currentChat._id === "") {
        console.log("new chat")
        if (!currentChat.members[1] || currentChat.members[1] === "") {
          console.log("missing member id in duo chat")
          return
        }
        let newChat = await fetch("/api/startConversation", {
          credentials: "include",
          method: "post",
          // headers: { 'ngrok-skip-browser-warning': 'true', "Content-Type": "application/json" },
          headers: { 'Bypass-Tunnel-Reminder': 'true', "Content-Type": "application/json" },
          body: JSON.stringify({
            receiverId: currentChat.members[1].split(":")[1],
            receiverName: currentChat.chatName,
            chatType: currentChat.type,
          })
        })
        let newChatData = await newChat.json()
        if (newChatData.status === "SUCCESS") {
          console.log("new conversation", newChatData)
          currentChatId = newChatData.chatId
          let friend = friendsObject.current.get(`friend-${newChatData.receiverId}`)
          if (currentChat.type === "duo" && friend !== undefined) {
            console.log("updated friend in search")
            friendsObject.current.set(`friend-${newChatData.chatId}`, {
              ...friend,
              chatId: newChatData.chatId
            })
          }
          messageListRef.current.unshift({
            ...newChatData.member,
            latestMessage: message
          })
          console.log(messageListRef.current)
          setCurrentChat(prev => {
            return {
              ...prev,
              _id: currentChatId,
              dateCreated: newChatData.dateCreated,
              dateCreatedInMs: newChatData.dateCreatedInMs,
              // latestMessage: message,
              // latestMessageMs: newChatData.chat.dateCreatedInMs,
            }
          })
        } else {
          console.log(newChatData)
          if (newChatData.message === "Chat already exists") {
            currentChatId = newChatData.chat._id
            setCurrentChat({
              ...newChatData.chat,
              _id: newChatData.chat._id,
              chatName: newChatData.member.chatTitle,
              members: currentChat.members,
              // latestMessage: message,
              // latestMessageMs: newChatData.chat.latestMessageMs,
            })
          } else {
            return
          }
        }
      }
      let send = await fetch("/api/sendMessage", {
        credentials: "include",
        method: "post",
        // headers: { 'ngrok-skip-browser-warning': 'true', "Content-Type": "application/json" },
        headers: { 'Bypass-Tunnel-Reminder': 'true', "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: currentUser.username,
          senderId: currentUser.userId,
          chatId: currentChatId,
          message: message,
          messageType: showReplyBox.show ? "reply" : "message",
          replyMessage: showReplyBox.message,
          replyId: showReplyBox.replyId,
          replyMessageMs: showReplyBox.replyMessageMs,
        })
      })

      let messageResponse = await send.json()
      console.log(messageResponse)
      if (messageResponse.status === "SUCCESS") {
        socket.emit("message", [messageResponse.sentMessage], currentChat.members)
        setMessage("")
        setShowReplyBox({
          show: false,
          message: "",
          replyMessageMs: 0,
          replyId: "",
          replyOriginMessageType: ""
        })
        setCurrentChat(prev => {
          return {
            ...prev,
            latestMessage: message,
            latestMessageMs: messageResponse.dateAddedInMs,
          }
        })
      } else {
        console.log(messageResponse)
      }
    } catch (error) {
      console.log(error)
    }
  }

  async function handleSendFriendRequest(receiverId: string, receiverName: string, searchIndex: number) {
    let res = await sendFriendRequest(receiverId, receiverName)
    if (res.status === "SUCCESS") {
      console.log("sending request", res)
      let tempResults = [...userSearchResults]
      if (tempResults[searchIndex].user._id === receiverId) {
        console.log("user result idex found")
        tempResults[searchIndex].relationship = "requestSent"
        tempResults[searchIndex].friendRequestId = res.request!._id
      }
      setUserSearchResults([...tempResults])

    } else {
      console.log(res)
    }
  }

  async function handleAcceptFriendRequest(senderId: string, name: string, requestId: string, searchIndex: number) {
    let res = await acceptFriendRequest(senderId, name, requestId)
    if (res.status === "SUCCESS") {
      console.log(res)
      let tempResults = [...userSearchResults]
      if (tempResults[searchIndex].user._id === senderId) {
        console.log("user result idex found")
        tempResults[searchIndex].relationship = "friends"
        tempResults[searchIndex].friendRequestId = ""
        tempResults[searchIndex].chatId = "new"
      }
      setUserSearchResults([...tempResults])
      // friendsObject.current.set(`friend-${res.friend.friendId}`, res.friend)
    } else {
      console.log(res)
    }
  }

  async function handleCancelFriendRequest(requestId: string, receiverId: string, searchIndex: number) {
    console.log(requestId)
    let res = await cancelFriendRequest(requestId)
    if (res.status === "SUCCESS") {
      let tempResults = [...userSearchResults]
      if (tempResults[searchIndex].user._id === receiverId) {
        console.log("user result idex found")
        tempResults[searchIndex].relationship = "none"
      }
      setUserSearchResults([...tempResults])
    } else {
      console.log(res)
    }
  }

  let searchController = useRef<AbortController | null>(null)
  let searchSignal = useRef<AbortSignal | null>(null)

  async function searchUsers(e: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    try {
      if (searchController.current) {
        searchController.current.abort()
      }
      searchController.current = new AbortController()
      searchSignal.current = searchController.current.signal
      setSearchUserInput(e.target.value)
      let res = await fetch('/api/searchUsers', {
        method: "post",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          searchString: e.target.value
        }),
        signal: searchSignal.current
      })
      let searchResult: searchUsersResponse = await res.json()
      if (searchResult.status === "SUCCESS") {
        let results: userSearchResult[] = searchResult.results.map((item: User) => {
          let relationship: userRelationship = "none"
          let requestId = ""
          let chatId = ""
          if (item._id === currentUser.userId) {
            relationship = "self"
          } else if (friendsObject.current.get(`friend-${item._id}`)) {
            relationship = "friends"
            chatId = friendsObject.current.get(`friend-${item._id}`)!.chatId
          } else if (friendRequestList.current.get(`friendRequest-${item._id}`)) {
            console.log("request received", item._id)
            relationship = "requestReceived"
            requestId = friendRequestList.current.get(`friendRequest-${item._id}`)!._id
          } else if (sentFriendRequestList.current.get(`friendRequest-${item._id}`)) {
            relationship = "requestSent"
            requestId = sentFriendRequestList.current.get(`friendRequest-${item._id}`)!._id
          }

          return {
            user: {
              _id: item._id,
              user: item.user,
              dateJoined: item.dateJoined
            },
            relationship: relationship,
            friendRequestId: requestId,
            chatId: chatId
          }
        })
        setUserSearchResults(results)
      }
    } catch (error) {
      console.log(error)
    }
  }

  async function handleChangeChat(chatId: string, title: string, type: chatType, memberId = "", latestMessage = "", latestMessageMs = 0) {
    try {
      if (currentChat._id === chatId) {
        // setOpenSearch(false)
        globalCloseModal(setOpenSearch)
        return
      }
      if (chatId === "new" || chatId === "none") {
        setMessageList([])
        console.log("new chat")
        setCurrentChat({
          _id: "new",
          chatName: title,
          dateCreated: "",
          dateCreatedInMs: 0,
          latestMessage: latestMessage,
          latestMessageMs: latestMessageMs,
          members: [`user:${currentUser.userId}`, `user:${memberId}`],
          type: type
        })
        currentCursor.current = null
        currentCursorMs.current = 0
        setMoreChats(false)
        // setOpenSearch(false)
        globalCloseModal(setOpenSearch)
        return
      }
      currentCursor.current = null
      let messages = await fetch("api/getMessages", {
        method: "post",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatId: chatId,
          chatCursor: currentCursor.current,
          action: "changeChat"
        })
      })

      let messagesData = await messages.json()
      if (messagesData.status === "SUCCESS") {
        currentCursor.current = messagesData.nextCursor
        currentCursorMs.current = messagesData.cursorMs
        setMoreChats(messagesData.nextCursor === "end" ? false : true)
        console.log(messagesData.data)
        setMessageList(messagesData.data.reverse())
        let members = messagesData.members.map((item: { userId: string }) => {
          return `user:${item.userId}`
        })
        setCurrentChat({
          chatName: title,
          _id: messagesData.chatId,
          dateCreated: "",
          dateCreatedInMs: 0,
          latestMessage: latestMessage,
          latestMessageMs: latestMessageMs,
          type: type,
          members: members
        })
        // setOpenSearch(false)
        globalCloseModal(setOpenSearch)
        // if (messagesDivBottom.current) {
        //   messagesDivBottom.current.scrollTop = messagesDivBottom.current.scrollHeight
        // }
      } else {
        console.log(messagesData)
        if (messagesData.message === 'Error getting members') {
          setMessageList([])
          setCurrentChat({
            _id: "new",
            chatName: title,
            dateCreated: "",
            dateCreatedInMs: 0,
            latestMessage: "",
            latestMessageMs: 0,
            type: type,
            members: [`user:${currentUser.userId}`, `user:${memberId}`],
          })
        }
        currentCursor.current = null
        currentCursorMs.current = 0
        setMoreChats(false)
        // setOpenSearch(false)
        globalCloseModal(setOpenSearch)
      }
    } catch (error) {
      console.log(error)
    }
  }

  async function loadMoreChats(chatId: string) {
    try {
      console.log("load more chats")
      let messages = await fetch("api/getMessages", {
        method: "post",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatId: chatId,
          chatCursor: currentCursor.current,
          action: "loadMoreChats"
        })
      })

      let messagesData = await messages.json()
      currentCursor.current = messagesData.nextCursor
      currentCursorMs.current = messagesData.cursorMs
      setMoreChats(messagesData.nextCursor === "end" ? false : true)
      console.log(messagesData.data)
      let sortedMessages = messagesData.data.reverse()
      setMessageList(prev => {
        return [...sortedMessages, ...prev]
      })
    } catch (error) {
      console.log(error)
    }
  }

  async function jumpToReply(messageId: string | undefined, latestMessageMs: number) {
    console.log(messageId, latestMessageMs, currentCursorMs.current)
    if (messageId) {
      if (currentCursorMs.current <= latestMessageMs) {
        console.log("message in cursor boundary")
        if (messagesRef) {
          let replyNode = messagesRef.current.get(`message-${messageId}`)
          console.log("jump to reply", replyNode)
          replyNode?.scrollIntoView({ behavior: "smooth" })
        }
      } else {
        console.log("message out of boundary")
        let messages = await fetch("api/getMessages", {
          method: "post",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chatId: currentChat._id,
            chatCursor: currentCursor.current,
            action: "jumpToTimestamp",
            jumpToMs: latestMessageMs
          })
        })

        let messagesData = await messages.json()
        console.log(messagesData)
        if (messagesData.status = "SUCCESS") {
          currentCursor.current = messagesData.nextCursor
          currentCursorMs.current = messagesData.cursorMs
          setMoreChats(messagesData.nextCursor === "end" ? false : true)
          let sortedMessages = messagesData.data.reverse()
          setMessageList(prev => {
            return [...sortedMessages, ...prev]
          })
        }
      }
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      console.log(e.target.files)
      const filesArray = Array.from(e.target.files)
      console.log(filesArray)
      setFile(filesArray)
      // setOpenAttachmentsModal(true)
      globalOpenModal(setOpenAttachmentsModal)
    }
  }

  async function sendAttachments() {
    try {
      if (file.length === 0) {
        return
      }
      let formValues = new FormData()
      // append metadata first so multer engine can process data before storing files
      formValues.append("dataValues", JSON.stringify({
        chatId: currentChat._id,
        sender: currentUser.username,
        senderId: currentUser.userId,
        caption: fileCaption
      }))
      file.forEach((item: File) => {
        formValues.append("files", item)
      })
      let request = await fetch("/api/sendAttachment", {
        method: "post",
        body: formValues
      })

      let result = await request.json()
      if (result.status === "SUCCESS") {
        setOpenAttachmentsModal(false)
        setFileCaption("")
        socket.emit("message", result.sentMessage, currentChat.members)
        console.log(result)
      }
    } catch (error) {
      console.log(error)
    }
  }

  async function initiateCall(withvideo: boolean) {
    try {
      console.log("initiating call")
      setShowCallDiv(true)
      setCallFullscreen(false)
      setIsVideoCall(withvideo)
      setCallSender(true)
      setIncomingCallUsers(currentChat.members)
      // console.log(await navigator.mediaDevices.enumerateDevices())
      // navigator.mediaDevices.getDisplayMedia({
      //   video: {
      //     displaySurface: 'application',
      //   }
      // })
      navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: withvideo
      })
        .then(async stream => {
          setCallStream(stream)
          // console.log("user stream", stream.getTracks())
          if (videoCallRefLocal.current && withvideo) {
            videoCallRefLocal.current.srcObject = stream
          }
          if (videoCallRef.current && withvideo) {
            videoCallRef.current.srcObject = stream
          }
          const peerConfiguration = {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun.cloudflare.com:3478' }
            ]
          }
          webRtcCall.current = new RTCPeerConnection(peerConfiguration)
          stream.getTracks().forEach(track => {
            webRtcCall.current?.addTrack(track, stream)
          })
          webRtcCall.current.addEventListener("icecandidate", event => {
            // console.log("new ice candidate", event)
            socket.emit("newicecandidate", currentChat.members, event.candidate)
          })
          webRtcCall.current.addEventListener("connectionstatechange", event => {
            console.log("connsection state update", event)
            if (webRtcCall.current) {
              setCallConnectionStatus(webRtcCall.current.connectionState)
            }
            if (webRtcCall.current?.connectionState === "connected") {
              console.log("call connected", webRtcCall.current?.connectionState)
            }
          })

          webRtcCall.current.addEventListener("track", async event => {
            const [remoteStream] = event.streams
            if (videoCallRef.current && withvideo) {
              videoCallRef.current.srcObject = remoteStream
            }
          })
          const offer = await webRtcCall.current.createOffer()
          await webRtcCall.current.setLocalDescription(offer)
          socket.emit("webrtcoffer", currentChat.members, offer, withvideo)
        })
        .catch(error => {
          console.log("error getting devices", error)
        })
    } catch (error) {
      console.log(error)
    }
  }

  async function endCall() {
    if (callStream) {
      callStream.getTracks().forEach(track => {
        track.stop()
      })
    }
    setShowCallDiv(false)
    setCallFullscreen(false)
    setIsVideoCall(false)
    webRtcCall.current?.close()
    webRtcCall.current = null
  }


  async function declineCall(users: string[]) {
    socket.emit("declinecall", users)
    endCall()
  }

  let messagesNode = messageList.map((item: MessageItem, key: number) => {
    // messagesRef.current.set(`message-${item._id}`, item)
    return <Message
      key={key}
      _id={item._id}
      chatId={item.chatId}
      message={item.message}
      messageType={item.messageType}
      sender={item.sender}
      senderName={item.senderName}
      replyId={item.replyId ? item.replyId : ""}
      replyMessage={item.replyMessage ? item.replyMessage : ""}
      replyMessageMs={item.replyMessageMs ? item.replyMessageMs : 0}
      // memberId={item.memberId}
      dateAdded={item.dateAdded}
      dateAddedInMs={item.dateAddedInMs}
      myUserId={currentUser.userId}
      showReply={setShowReplyBox}
      messagesRef={messagesRef.current}
      jumpToReply={jumpToReply}
      fileName={item.messageType === "file" ? item.fileName : ""}
      fileId={item.messageType === "file" ? item.fileId : ""}
      fileSize={item.messageType === "file" ? item.fileSize : 0}
    />
  })

  let userSearchResultsNode = userSearchResults.map((item: userSearchResult, key: number) => {
    // console.log("result", item)
    return <div key={key} style={{ cursor: "pointer" }} className="search-result-div">
      <div className="search-result-image" onClick={() => {globalCloseModal(setOpenSearch); showUserProfile(item.user._id)}}></div>
      <p id={item.user._id} style={{ cursor: "pointer" }}>{item.user.user}</p>
      <button className="btn-main" style={{ display: item.relationship === "none" ? "block" : "none" }} onClick={() => handleSendFriendRequest(item.user._id, item.user.user, key)}>add</button>
      <button className="btn-main" style={{ display: item.relationship === "friends" || item.relationship === "self" ? "block" : "none" }} onClick={() => handleChangeChat(item.chatId, item.user.user, "duo", item.user._id)}>message</button>
      <button className="btn-main" style={{ display: item.relationship === "requestSent" ? "block" : "none" }} onClick={() => handleCancelFriendRequest(item.friendRequestId, item.user._id, key)}>cancel request</button>
      <button className="btn-main" style={{ display: item.relationship === "requestReceived" ? "block" : "none" }} onClick={() => handleAcceptFriendRequest(item.user._id, item.user.user, item.friendRequestId, key)}>accept request</button>
    </div>
  })

  let chatsNode = chats.map((item: Member, key: number) => {
    // let shortText = item.latestMessage.slice(0, 30)
    // if(chats.length === 0) {
    //   return <p>No chats</p>
    // }
    return <div className="recentchats-item" key={key} onClick={() => handleChangeChat(item.chatId, item.chatTitle, item.type, "", item.latestMessage, item.latestMessageMs)} style={{ backgroundColor: item.chatId === currentChat._id ? "rgb(138, 204, 200)" : "rgb(236, 236, 236)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
        <div className="recentchats-item-image">
          <p style={{ margin: "0px", fontSize: "0.8em" }}>{item.chatTitle[0].toUpperCase() + item.chatTitle[1].toUpperCase()}</p>
        </div>
        <div className="recentchats-item-details">
          <p style={{ margin: "0px", fontWeight: "bold" }}>{item.chatTitle}</p>
          <p className="recentchats-item-details-message">{item.latestMessage}</p>
        </div>
      </div>
      <p style={{ margin: "0px", fontSize: "0.7em", color: "gray", whiteSpace: "nowrap" }}>{new Date(item.latestMessageMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
    </div>

  })

  function removeSelectedFile(position: number) {
    let temp = file.filter((_, index: number) => {
      return index != position
    })
    setFile(temp)
  }

  let filesListNode = file.map((item: File, index: number) => {
    return <div className="attachments-item" key={index}>
      <img src={filePdf} alt="pdf file" style={{ height: "50px" }} />
      <p>{item.name} {item.size}</p>
      <img src={close} alt="remove file" style={{ height: "1em", marginLeft: "auto", cursor: "pointer" }} onClick={() => removeSelectedFile(index)} />
    </div>
  })

  return (
    <>
      <div className="chat-div-main">

        <div className="modal-outer" style={searchUsersModalStyle}>
          <div className="modal-inner" style={{ display: "flex", flexDirection: "column", alignItems: "start" }} ref={openSearch ? currentOpenModalRef : null}>
            {/* <img src={close} alt="" className="close-modal" onClick={() => setOpenSearch(false)} /> */}
            <img src={close} alt="" className="close-modal" onClick={() => globalCloseModal(setOpenSearch)} />
            <div className="chatlist-search-div">
              <img src={search} alt="search" className="chatlist-search-icon" />
              <input type="text" className="chatlist-search-input" placeholder="find friends or users" onChange={searchUsers} value={searchUserInput} />
            </div>
            <div className="search-results-outer">
              {userSearchResultsNode}
            </div>
          </div>
        </div>

        <div className="modal-outer" style={attachmentsModalStyle}>
          <div className="modal-inner" style={{ display: "flex", flexDirection: "column", alignItems: "start" }} ref={openAttachmentsModal ? currentOpenModalRef : null}>
            <img src={close} alt="" className="close-modal" onClick={() => { globalCloseModal(setOpenAttachmentsModal); setFile([]); setFileCaption("") }} />
            <div className="attachments-div">
              {filesListNode}
            </div>
            <form className="attachment-caption-form" action={sendMessage}>
              <input className="attachment-caption" type="text" name="message-input" id="messageInput" placeholder="add a caption" value={fileCaption} onInput={updateFileCaption} />
              <button type="button" className="btn-main" onClick={sendAttachments}>Send</button>
            </form>
          </div>
        </div>
        <div className={`call-outer-div ${callFullscreen ? "call-fullscreen" : ""}`} style={{ display: showCallDiv ? "flex" : "none" }}>
          <img src={fullscreenLight} alt="full screen light" className="call-fullscreen-icon" onClick={() => setCallFullscreen(true)} style={{ display: callFullscreen ? "none" : "block" }} />
          <img src={windowedLight} alt="full screen light" className="call-fullscreen-icon" onClick={() => setCallFullscreen(false)} style={{ display: callFullscreen ? "block" : "none" }} />
          <p style={{ margin: "0", color: "white", fontWeight: "bold", fontSize: "1.2em" }}>{currentChat.chatName}</p>
          <div className="call-user-div" style={{ display: isVideoCall ? "none" : "block" }}>
            {/* <p style={{margin: "0", color: "white"}}>{currentChat.chatName}</p> */}
          </div>
          <video autoPlay playsInline controls={false} ref={videoCallRef} className="call-video" style={{ display: isVideoCall ? "block" : "none" }}></video>
          <video autoPlay playsInline controls={false} ref={videoCallRefLocal} className="call-video-local" style={{ display: isVideoCall ? "block" : "none" }}></video>
          <audio ref={audioCallRef} className="call-audio" autoPlay playsInline></audio>
          <p style={{ margin: "10px 0px" }}>{callConnectionStatus}</p>
          <div className="call-buttons-div">
            <div className="call-button" onClick={() => declineCall(incomingCallUsers)} style={{ backgroundColor: "red" }}>
              <img src={phoneLight} alt="phone" style={{ height: "2em", transform: "rotate(-45deg)" }} />
            </div>
            <div className="call-button" onClick={endCall} style={{ backgroundColor: "green", display: callSender ? "none" : "flex" }}>
              <img src={phoneLight} alt="phone" style={{ height: "2em", transform: "rotate(-45deg)" }} />
            </div>
            <div className="call-button" onClick={() => setIsVideoCall(prev => !prev)}>
              <img src={video} alt="phone" style={{ height: "1.2em" }} />
            </div>
            <div className="call-button">
              <img src={audio} alt="audio" style={{ height: "1.2em" }} />
            </div>
            {/* <div className="call-button">
              <img src={phoneLight} alt="phone" style={{height: "2em", transform: "rotate(-45deg)"}}/>
            </div> */}
          </div>
        </div>

        <div className="conversations-div" style={{ display: window.innerWidth > 700 ? "flex" : currentChat._id === "" ? "flex" : "none" }}>
          <div style={{ padding: "0.5em" }}>
            {/* <p style={{ fontSize: "2em", margin: "0em" }}>Chats</p> */}
            <div style={{ display: "flex", gap: "0.5em", marginBottom: "1em" }}>
              {/* <button onClick={() => setOpenSearch(true)} className="btn-main" style={{ display: "flex", alignItems: "center", gap: "3px" }}><img src={searchLight} style={{ height: "1em" }}></img> search</button> */}
              <button onClick={() => globalOpenModal(setOpenSearch)} className="btn-main modal-open" style={{ display: "flex", alignItems: "center", gap: "3px" }}><img src={searchLight} style={{ height: "1em" }}></img> search</button>
            </div>
            <p style={{ fontSize: "1.2em", margin: "0em", marginBottom: "0px", marginTop: "1em" }}>Recents</p>
            <div className="messages-filter-div">
              <div className="messages-filter-tab messages-filter-tab-selected">
                <p>all</p>
              </div>
              <div className="messages-filter-tab">
                <p>unread</p>
              </div>
              <div className="messages-filter-tab">
                <p>groups</p>
              </div>

            </div>
          </div>
          {/* <p style={{margin: "0", display: chats.length === 0 ? "inline" : "none"}}>No chats</p> */}
          <div className="recentchats-div">
            {chatsNode}
          </div>
        </div>

        <div className="chat-div" style={{ display: window.innerWidth > 700 ? "flex" : currentChat._id === "" ? "none" : "flex" }}>
          <div className="chat-header" style={{ display: currentChat._id === "" ? "none" : "flex" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "1em" }}>
              <img src={arrowLeft} alt="arrowLeft" style={{ height: "1.2em", cursor: "pointer" }} onClick={clearCurrentChat} />
              <p style={{ margin: "0px", cursor: "pointer" }}>{currentChat.chatName} <span style={{ display: currentChat._id === "new" || currentChat._id === "" ? "inline" : "none" }}>new</span></p>
            </div>
            <div className="chat-header-options">
              <img src={phone} alt="phone" style={{ height: "1.2em", cursor: "pointer" }} onClick={() => initiateCall(false)} />
              <img src={video} alt="video" style={{ height: "1.2em", cursor: "pointer" }} onClick={() => initiateCall(true)} />
              <img src={search} alt="search" style={{ height: "1.2em", cursor: "pointer" }} />
              <img src={options} alt="options" style={{ height: "1.2em", cursor: "pointer" }} />
            </div>
          </div>
          <div className="messages-div" id="messagesDiv" ref={messagesDivBottom}>
            <button onClick={() => loadMoreChats(currentChat._id)} style={{ display: moreChats ? "block" : "none", margin: "auto" }}>load more</button>
            {messagesNode}
            <div id="messageEnd"></div>
          </div>
          <div className="send-message-div" style={{ display: currentChat._id === "" ? "none" : "block" }}>
            <div className="reply-div" style={{ display: showReplyBox.show ? "block" : "none" }}>
              <img src={close} alt="close reply" style={{ height: "10px", float: "right", cursor: "pointer", paddingLeft: "1em" }} onClick={() => setShowReplyBox({ show: false, message: "", replyMessageMs: 0, replyId: "", replyOriginMessageType: "" })} />
              <p style={{ margin: "0px", fontSize: "0.8em", marginRight: "1em" }}>{showReplyBox.message}</p>
            </div>
            <form className="send-message-form" action={sendMessage} style={{ display: currentChat._id === "" ? "none" : "flex" }}>
              <input type="file" onChange={handleFileSelect} ref={fileInputRef} style={{ display: "none" }} multiple />
              <input className="send-message-input" type="text" name="message-input" id="messageInput" onInput={updateMessageInput} value={message} />
              <img src={attachment} alt="attachment" style={{ height: "1.2em", cursor: "pointer" }} onClick={() => fileInputRef.current?.click()} />
              <button type="submit" className="btn-main">Send</button>
            </form>
          </div>
        </div>
      </div>
    </>
  )
}

export default Messages