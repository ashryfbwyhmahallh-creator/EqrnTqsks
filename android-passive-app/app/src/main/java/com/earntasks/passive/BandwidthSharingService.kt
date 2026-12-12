package com.earntasks.passive

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import java.net.HttpURLConnection
import java.net.URL

class BandwidthSharingService : Service() {

    private val handler = Handler(Looper.getMainLooper())
    private var isRunning = false
    private var subId: String = ""
    private var elapsedSeconds = 0L

    companion object {
        const val CHANNEL_ID = "earntasks_passive_channel"
        const val NOTIFICATION_ID = 1001
        const val EXTRA_SUB_ID = "extra_sub_id"
        private const val HEARTBEAT_INTERVAL_MS = 60_000L
        private const val PASSIVE_POSTBACK_URL = "https://eqrntqsks.vercel.app/api/passive/postback"
        // عدّل قيمة النقاط لكل دقيقة حسب ما تراه مناسباً (100 نقطة = 1.0 دولار في postback.ts)
        private const val POINTS_PER_MINUTE = 1
        // ضع نفس قيمة PASSIVE_APP_SECRET أو POSTBACK_SECRET من إعدادات Vercel إذا كنت مفعّلاً التحقق السري، أو اتركها فارغة ""
        private const val APP_SECRET = ""
    }

    private val heartbeatRunnable = object : Runnable {
        override fun run() {
            if (!isRunning) return
            elapsedSeconds += 60L
            if (isNetworkConnected() && subId.isNotBlank()) {
                sendPostback(subId, elapsedSeconds)
            }
            handler.postDelayed(this, HEARTBEAT_INTERVAL_MS)
        }
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        subId = intent?.getStringExtra(EXTRA_SUB_ID)?.trim().orEmpty()
        startForeground(NOTIFICATION_ID, buildNotification("Active • Link ID: ${subId.take(8)}..."))

        if (!isRunning) {
            isRunning = true
            handler.postDelayed(heartbeatRunnable, HEARTBEAT_INTERVAL_MS)
        }
        return START_STICKY
    }

    override fun onDestroy() {
        isRunning = false
        handler.removeCallbacks(heartbeatRunnable)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun isNetworkConnected(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun escapeJson(value: String): String {
        return value.replace("\\", "\\\\").replace("\"", "\\\"")
    }

    private fun sendPostback(userSubId: String, seconds: Long) {
        Thread {
            try {
                val eventId = "${userSubId}_${seconds}"
                val url = URL(PASSIVE_POSTBACK_URL)
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 10_000
                    readTimeout = 10_000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json; charset=UTF-8")
                }

                val safeSubId = escapeJson(userSubId)
                val safeEventId = escapeJson(eventId)
                val safeSecret = escapeJson(APP_SECRET)

                val payload = """
                    {"subid":"$safeSubId","event_id":"$safeEventId","points":$POINTS_PER_MINUTE,"active_seconds":$seconds,"platform":"android","secret":"$safeSecret"}
                """.trimIndent()

                conn.outputStream.use { os ->
                    os.write(payload.toByteArray(Charsets.UTF_8))
                }
                conn.responseCode
                conn.disconnect()
            } catch (_: Exception) {
                // إعادة المحاولة في النبضة التالية
            }
        }.start()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "EarnTasks Background Sharing",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Keeps EarnTasks background session running"
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(contentText: String): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("EarnTasks Passive Income")
            .setContentText(contentText)
            .setSmallIcon(android.R.drawable.stat_sys_upload_done)
            .setOngoing(true)
            .build()
    }
}
