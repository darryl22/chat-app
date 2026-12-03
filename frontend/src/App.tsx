import './App.css'
import Messages from "./Messages"
import Login from './Login'
import Signup from './Signup'
import { socket } from "./socket"
import { Routes, Route, Link } from 'react-router-dom'
import React, { useRef, useState, useEffect } from 'react'
import { useNavigate } from "react-router-dom";
import { MainContext } from './context/MainContext'
import close from "./assets/logos/close.png"
import menu from "./assets/logos/menu.svg"
import alert from "./assets/logos/alert.svg"
import loader from "./assets/logos/loader.svg"
import { dateToTimePassed } from './utilityFunctions'
import type { alertType, Notification, FriendRequest, CurrentUser, Friend, User } from './TsAssets'
import type { cancelFriendRequestResponse, acceptFriendRequestResponse, friendRequestResponse, getProfileResponse } from './TsResponseTypes'

interface Alert {
  alertIndex: number,
  message: string,
  type: alertType
}

interface AlertIdObject {
  [key: number]: number
}

function App() {
  const navigate = useNavigate()
  const [loadReady, setLoadReady] = useState(false)
  const [loggedInState, setLoggedInState] = useState(false)
  const [currentUser, setCurrentUser] = useState<CurrentUser>({
    username: "",
    userId: "",
    theme: ""
  })
  const [socketConnected, setSocketConnected] = useState(socket.connected)
  const [theme, setTheme] = useState("light")
  const [showNavMenu, setShowNavMenu] = useState(false)
  const [showNavNotifications, setShowNavNotifications] = useState(false)
  const [notificationsList, setNotificationsList] = useState<Notification[]>([])
  const friendRequestList = useRef<Map<string, FriendRequest>>(new Map())
  const sentFriendRequestList = useRef<Map<string, FriendRequest>>(new Map())
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [profileViewerUser, setProfileViewerUser] = useState<User | null>(null)

  const friendsObject = useRef<Map<string, Friend>>(new Map())

  const [alertsList, setAlertsList] = useState<Alert[]>([])
  const menuRef = useRef<HTMLImageElement>(null)
  const notificationsRef = useRef<HTMLImageElement>(null)
  const notificationsDivRef = useRef<HTMLDivElement>(null)


  const menuClickController = useRef<AbortController>(null)
  const menuClickSignal = useRef<AbortSignal>(null)
  const notificationsClickController = useRef<AbortController>(null)
  const notificationsClickSignal = useRef<AbortSignal>(null)

  // const [alertsList, setAlertsList] = useState<Map<string, Alert>>(new Map())
  const alertsTimeoutId = useRef<AlertIdObject>({})
  // const clearAlertRef = useRef<undefined | number>(undefined)
  // const alertTimeoutRef = useRef([])
  const currentOpenModalRef = useRef<HTMLDivElement | null>(null)
  const modalListenerContoller = useRef<AbortController>(null)
  const modalListenerSignal = useRef<AbortSignal>(null)

  const profileModalStyle: React.CSSProperties = {
    opacity: showProfileModal ? 1 : 0,
    pointerEvents: showProfileModal ? "auto" : "none"
  }

  function globalCloseModal(setModalOpen: (setModalOpen: boolean) => void) {
    setModalOpen(false)
    if (modalListenerContoller.current) {
      modalListenerContoller.current.abort()
    }
  }

  function globalOpenModal(setModalOpen: (setModalOpen: boolean) => void) {
    setModalOpen(true)
    if (modalListenerContoller.current) {
      modalListenerContoller.current.abort()
    }
    modalListenerContoller.current = new AbortController()
    modalListenerSignal.current = modalListenerContoller.current.signal
    document.addEventListener('click', (e: MouseEvent) => {
      let isModalButton = false
      if (e.target instanceof HTMLElement && e.target.classList.contains("modal-open")) {
        isModalButton = true
      }
      if (currentOpenModalRef.current) {
        if (!currentOpenModalRef.current.contains(e.target as HTMLElement) && !isModalButton) {
          globalCloseModal(setModalOpen)
        }
      }
      //set capture to true to get elements that are unmounted on click
    }, { signal: modalListenerSignal.current, capture: true })
  }

  useEffect(() => {
    let idVal = ""
    // console.log(dateToTimePassed("2026-12-02T10:28:20.659Z"))
    async function getUserData() {
      try {
        let res = await fetch("/api/getUserData", {
          credentials: "include",
          method: "post",
          // headers: { 'ngrok-skip-browser-warning': 'true', "Content-Type": "application/json" },
          headers: { 'Bypass-Tunnel-Reminder': 'true', "Content-Type": "application/json" },
        })
        let data = await res.json()
        if (data.status === "SUCCESS") {
          idVal = data.user._id
          setNotificationsList([...data.notifications])
          data.friendRequests.forEach((item: FriendRequest) => {
            friendRequestList.current.set(`friendRequest-${item.senderId}`, item)
          })
          data.friendRequestsSent.forEach((item: FriendRequest) => {
            sentFriendRequestList.current.set(`friendRequest-${item.receiverId}`, item)
          })
          // console.log("sent requests", sentFriendRequestList)
          // console.log("received requests", friendRequestList)
          setCurrentUser({
            username: data.user.user,
            userId: data.user._id,
            theme: ""
          })
          data.friends.forEach((item: Friend) => {
            friendsObject.current.set(`friend-${item.friendId}`, item)
          })
          setLoggedInState(true)
          setLoadReady(true)
        } else {
          console.log(data)
          // navigate("/login")
          setLoadReady(true)

        }
      } catch (error) {
        console.log(error)
      }
    }

    async function connectSocket() {
      setSocketConnected(true)
      console.log("socket connected")
      socket.emit("joinroom", idVal)
    }

    async function connectSocketError(error: Error) {
      console.log("socket connection error", error)
    }

    async function receiveNotification(notification: Notification) {
      setNotificationsList(prev => {
        return [
          notification,
          ...prev
        ]
      })
    }
    getUserData()
      .then(() => {
        socket.on("connect", connectSocket)
        socket.on("connect_error", connectSocketError)
        socket.on("receiveNotification", receiveNotification)
      })
      .catch(error => {
        console.log(error)
      })
    return () => {
      menuClickController.current?.abort()
      notificationsClickController.current?.abort()
      socket.off("connect", connectSocket)
      socket.off("connect_error", connectSocketError)
      socket.off("receiveNotification", receiveNotification)
    }
  }, [loggedInState])

  useEffect(() => {
    if (!showProfileModal) {
      setProfileViewerUser(null)
    }
  }, [showProfileModal])

  async function logOutUser() {
    let res = await fetch("/api/logout", {
      credentials: "include",
      headers: { 'ngrok-skip-browser-warning': 'true' }
    })
    let data = await res.json()
    if (data.status === "ERROR") {
      console.log(data.message)
    } else {
      setLoggedInState(false)
      setNotificationsList([])
      friendsObject.current.clear()
      friendRequestList.current.clear()
      sentFriendRequestList.current.clear()
      console.log(data.message)
      navigate("/login", { replace: true })
    }
  }

  function openMenu() {
    if (!showNavMenu) {
      setShowNavMenu(true)
    } else {
      setShowNavMenu(false)
      menuClickController.current?.abort()
    }
    menuClickController.current = new AbortController()
    menuClickSignal.current = menuClickController.current.signal
    document.addEventListener('click', event => {
      if (menuRef.current && menuRef.current !== event.target) {
        console.log("clicked out")
        menuClickController.current?.abort()
        setShowNavMenu(false)
      }
    }, { signal: menuClickSignal.current })
  }

  function openNotifications() {
    if (!showNavNotifications) {
      setShowNavNotifications(true)
    } else {
      setShowNavNotifications(false)
      notificationsClickController.current?.abort()
    }
    notificationsClickController.current = new AbortController()
    notificationsClickSignal.current = notificationsClickController.current.signal
    document.addEventListener('click', event => {
      if (!notificationsRef.current?.contains(event.target as HTMLImageElement) && !notificationsDivRef.current?.contains(event.target as HTMLDivElement)) {
        console.log("clicked out")
        notificationsClickController.current?.abort()
        setShowNavNotifications(false)
      }
    }, { signal: notificationsClickSignal.current })
  }

  function clearAlert(index: number) {
    setAlertsList(prev => {
      let newList = prev.filter((item) => item.alertIndex !== index)
      return newList
    })
  }

  function AddAlert(message: string, type: alertType) {
    const alertIndex = alertsList.length
    setAlertsList(prev => {
      return [...prev, {
        alertIndex: alertIndex,
        message: message,
        type: type
      }]
    })
    console.log(alertsTimeoutId)
    alertsTimeoutId.current[alertIndex] = setTimeout(() => {
      clearAlert(alertIndex)
    }, 5000)
  }

  async function getProfile(userId: string): Promise<getProfileResponse> {
    let res = await fetch("/api/getProfile", {
      credentials: "include",
      method: "post",
      // ngrok header to skip interstitial tunnel warning page
      // headers: { 'ngrok-skip-browser-warning': 'true', "Content-Type": "application/json" },
      headers: { 'Bypass-Tunnel-Reminder': 'true', 'ngrok-skip-browser-warning': 'true', "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: userId
      })
    })

    let data = await res.json()
    return data
  }

  async function showUserProfile(userId: string) {
    let data = await getProfile(userId)
    if (data.status === "SUCCESS" && data.user) {
      setProfileViewerUser(data.user)
      globalOpenModal(setShowProfileModal)
    } else {
      console.log(data.status)
    }
  }

  async function sendFriendRequest(receiverId: string, receiverName: string): Promise<friendRequestResponse> {
    let res = await fetch("/api/sendFriendRequest", {
      credentials: "include",
      method: "post",
      // ngrok header to skip interstitial tunnel warning page
      // headers: { 'ngrok-skip-browser-warning': 'true', "Content-Type": "application/json" },
      headers: { 'Bypass-Tunnel-Reminder': 'true', 'ngrok-skip-browser-warning': 'true', "Content-Type": "application/json" },
      body: JSON.stringify({
        receiverId: receiverId,
        receiverName: receiverName,
        // senderName: user,
        // senderId: userId
      })
    })

    let data = await res.json()
    if (data.status === "SUCCESS") {
      socket.emit("friendRequest", receiverId, data.data)
      return data
    } else {
      return data
    }
  }

  async function acceptFriendRequest(id: string, name: string, requestId: string): Promise<acceptFriendRequestResponse> {
    let res = await fetch("/api/acceptFriendRequest", {
      credentials: "include",
      method: "post",
      // ngrok header to skip interstitial tunnel warning page
      // headers: { 'ngrok-skip-browser-warning': 'true', "Content-Type": "application/json" },
      headers: { 'Bypass-Tunnel-Reminder': 'true', "Content-Type": "application/json" },
      body: JSON.stringify({
        senderId: id,
        senderName: name,
        requestId: requestId
      })
    })
    let data: acceptFriendRequestResponse = await res.json()
    if (data.status === "SUCCESS") {
      friendsObject.current.set(`friend-${data.friend.friendId}`, data.friend)
    }
    return data
  }

  async function cancelFriendRequest(requestId: string): Promise<cancelFriendRequestResponse> {
    let res = await fetch("/api/cancelFriendRequest", {
      credentials: "include",
      method: "post",
      // ngrok header to skip interstitial tunnel warning page
      // headers: { 'ngrok-skip-browser-warning': 'true', "Content-Type": "application/json" },
      headers: { 'Bypass-Tunnel-Reminder': 'true', "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId: requestId
      })
    })

    let data = await res.json()
    return data
  }

  let alertsListNode = alertsList.map((item: Alert, index) => {
    return <div key={index} className='alert-item-div' style={{ backgroundColor: item.type === "ERROR" ? "rgb(255, 135, 135)" : "rgb(135, 255, 203)" }}>
      <img src={close} alt="close alert" style={{ height: "1em", float: "right", cursor: "pointer" }} onClick={() => clearAlert(index)} />
      <p><span style={{ fontWeight: "bold" }}>{item.type}</span>: {item.message}</p>
    </div>
  })

  let notificationsNode = notificationsList.map((item: Notification, index: number) => {
    if (item.data.type === "friendRequest") {
      const senderName = item.data.senderName
      const requestId = item.data._id
      return <div key={index} className='nav-alerts-item'>
        <div className='nav-alerts-item-logo'></div>
        <div className='nav-alerts-detail'>
          <p style={{ margin: "0", fontSize: "0.8em" }}>New friend request from {item.data.senderName}</p>
          <p style={{ margin: "0", fontSize: "0.8em" }}>{new Date(item.data.sendDateMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
          <button className='accept-request' onClick={() => acceptFriendRequest(item.data.senderId, senderName, requestId)}>Accept</button>
        </div>
      </div>
    } else if (item.data.type === "gameInvite") {
      return <div key={index} className='nav-alerts-item'>
        <div className='nav-alerts-item-logo'></div>
        <div className='nav-alerts-detail'>
          {/* <p style={{margin: "0", fontWeight: "bold"}}>New friend request from</p> */}
          <p style={{ margin: "0", fontSize: "0.8em" }}>You got an invite to play {item.data.gameName}</p>
          <p style={{ margin: "0", fontSize: "0.8em" }}>{new Date(item.data.sendDateMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
        </div>
      </div>
    } else if (item.data.type === "groupInvite") {
      return <div key={index} className='nav-alerts-item'>
        <div className='nav-alerts-item-logo'></div>
        <div className='nav-alerts-detail'>
          {/* <p style={{margin: "0", fontWeight: "bold"}}>New friend request from</p> */}
          <p style={{ margin: "0", fontSize: "0.8em" }}>You got an invite to {item.data.groupName}</p>
          <p style={{ margin: "0", fontSize: "0.8em" }}>{new Date(item.data.sendDateMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
        </div>
      </div>
    } else return
  })
  return (
    <MainContext value={{
      loggedInState,
      setLoggedInState,
      currentUser,
      setCurrentUser,
      theme,
      setTheme,
      globalOpenModal,
      globalCloseModal,
      setShowProfileModal,
      showUserProfile,
      currentOpenModalRef,
      AddAlert,
      setNotificationsList,
      sendFriendRequest,
      cancelFriendRequest,
      acceptFriendRequest,
      friendsObject,
      friendRequestList,
      sentFriendRequestList
    }}>
      {!loadReady ? <div className='page-loader-div-outer'>
        <div className='page-loader-div'>
          <p>Loading...</p>
          <img src={loader} alt="page loader" className='page-loader-spinner' />
        </div>
      </div> : <div className='router-div'>
        <div className='nav-div'>
          <div style={{ display: loggedInState ? "flex" : "none", gap: "0.5em", alignItems: "center" }}>
            <button onClick={logOutUser} className='btn-main'>Logout</button>
            <p style={{ margin: "0px" }}>{currentUser.username}</p>
            <Link to="/messages" className='nav-link'>Messages</Link>
          </div>
          <div style={{ display: loggedInState ? "none" : "flex", gap: "1em", alignItems: "center" }}>
            <Link to="/login" className='nav-link'>Login</Link>
            <Link to="/signup" className='nav-link'>Signup</Link>
          </div>
          <div style={{ display: "flex", gap: "1em", alignItems: "center", position: "relative" }}>
            <div className='nav-alerts-div'>
              <div className='nav-alerts-status'></div>
              <img ref={notificationsRef} src={alert} alt="nav alerts" className='nav-alerts-icon' onClick={openNotifications} />
            </div>
            <img ref={menuRef} src={menu} alt="nav menu" className='nav-menu-icon' onClick={openMenu} />
            <div className='nav-menu-items-div' style={{ display: showNavMenu ? "block" : "none" }}>
              <div className='nav-menu-items'>games</div>
              <div className='nav-menu-items'>profile</div>
            </div>
            <div ref={notificationsDivRef} className='nav-alerts-items-div' style={{ display: showNavNotifications ? "block" : "none" }}>
              <div className='nav-alerts-banner'>
                <p style={{ margin: "0", fontWeight: "bold" }}>Notifications</p>
              </div>
              <div className='alerts-scroll-container'>
                {notificationsNode}
              </div>
            </div>
          </div>
        </div>
        <div className='alerts-div'>
          {alertsListNode}
        </div>
        <div className="modal-outer" style={profileModalStyle}>
          <div className="modal-inner" style={{ display: "flex", flexDirection: "column", alignItems: "start" }} ref={showProfileModal ? currentOpenModalRef : null}>
            <img src={close} alt="" className="close-modal" onClick={() => globalCloseModal(setShowProfileModal)} />
            <div className='profile-viewer-div'>
              <div className="profile-viewer-banner"></div>
              <div className="profile-viewer-image"></div>
              <p className='profile-viewer-name'>{profileViewerUser?.user}</p>
              <p className='profile-viewer-date-joined'>Joined {profileViewerUser ? dateToTimePassed(profileViewerUser.dateJoined) : ""} ago</p>
            </div>
          </div>
        </div>

        <Routes>
          <Route path="/messages" element={<Messages />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Routes>
      </div>}
    </MainContext>
  )
}

export default App