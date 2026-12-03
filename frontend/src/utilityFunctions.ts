export function dateToTimePassed(date: string) {
    try {
        const currentDate = new Date()
        // console.log(currentDate.toISOString())
        const dateValInMs = currentDate.getTime() - new Date(date).getTime()
        const minuteInMs = 1000 * 60
        const hourInMs = minuteInMs * 60
        const dayInMs = hourInMs * 24
        const weekInMs = dayInMs * 7
        const monthInMs = dayInMs * 30
        const yearInMs = dayInMs * 365

        if (dateValInMs > yearInMs) {
            let yearsCount = Math.floor(((dateValInMs / yearInMs)))
            return `${yearsCount} year${yearsCount > 1 ? "s" : ""}`
        } else if (dateValInMs > monthInMs) {
            let monthsCount = Math.floor((dateValInMs / monthInMs))
            return `${monthsCount} month${monthsCount > 1 ? "s" : ""}`
        } else if (dateValInMs > weekInMs) {
            let weeksCount = Math.floor((dateValInMs / weekInMs))
            return `${weeksCount} week${weeksCount > 1 ? "s" : ""}`
        } else if (dateValInMs > dayInMs) {
            let daysCount = Math.floor((dateValInMs / dayInMs))
            return `${daysCount} day${daysCount > 1 ? "s" : ""}`
        } else if (dateValInMs > hourInMs) {
            let hoursCount = Math.floor((dateValInMs / hourInMs))
            return `${hoursCount} hour${hoursCount > 1 ? "s" : ""}`
        } else if (dateValInMs > minuteInMs) {
            let minutesCount = Math.floor((dateValInMs / minuteInMs))
            return `${minutesCount} minute${minutesCount > 1 ? "s" : ""}`
        } else {
            return "just now"
        }
    } catch (error) {
        console.log(error)
        return "invalid date"
    }
}