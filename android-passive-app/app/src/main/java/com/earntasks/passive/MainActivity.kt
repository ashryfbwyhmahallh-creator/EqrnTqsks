package com.earntasks.passive

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {

    private lateinit var subIdInput: EditText
    private lateinit var statusText: TextView
    private lateinit var startButton: Button
    private lateinit var stopButton: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        subIdInput = findViewById(R.id.subIdInput)
        statusText = findViewById(R.id.statusText)
        startButton = findViewById(R.id.startButton)
        stopButton = findViewById(R.id.stopButton)

        val prefs = getSharedPreferences("earntasks_prefs", MODE_PRIVATE)
        subIdInput.setText(prefs.getString("saved_subid", "") ?: "")

        requestNotificationPermissionIfNeeded()

        startButton.setOnClickListener {
            val subId = subIdInput.text.toString().trim()
            if (subId.isEmpty()) {
                statusText.text = "Please enter your Account Link ID first."
                return@setOnClickListener
            }

            prefs.edit().putString("saved_subid", subId).apply()

            val intent = Intent(this, BandwidthSharingService::class.java).apply {
                putExtra(BandwidthSharingService.EXTRA_SUB_ID, subId)
            }
            ContextCompat.startForegroundService(this, intent)
            statusText.text = "Status: Running in background..."
        }

        stopButton.setOnClickListener {
            val intent = Intent(this, BandwidthSharingService::class.java)
            stopService(intent)
            statusText.text = "Status: Stopped"
        }
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val permission = Manifest.permission.POST_NOTIFICATIONS
            if (ContextCompat.checkSelfPermission(this, permission) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, arrayOf(permission), 101)
            }
        }
    }
}
