import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native";
import { CameraView, useCameraPermissions } from "expo-camera";

import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, ScrollView, Text, View } from "react-native";

const STORAGE_KEY = "barcodeList";

export default function HomeScreen() {
  const isFocused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();
  const [barcodeList, setBarcodeList] = useState<
    { value: string; type: string; timestamp: string }[]
  >([]); // Scan history (persistent)
  // Load scan history from AsyncStorage on mount
  useEffect(() => {
    (async () => {
      try {
        const json = await AsyncStorage.getItem(STORAGE_KEY);
        if (json) {
          setBarcodeList(JSON.parse(json));
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  // Save scan history to AsyncStorage whenever it changes
  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(barcodeList)).catch(
      () => {}
    );
  }, [barcodeList]);
  const [pendingBarcode, setPendingBarcode] = useState<{
    value: string;
    type: string;
  } | null>(null); // Pending scan
  const scanBuffer = useRef<string[]>([]); // Recent scan values (data only)
  const scanning = useRef(false);

  // Camera permission check and request UI
  if (!permission) return <Text>Checking camera permission...</Text>;
  if (!permission.granted) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>Camera access is not granted.</Text>
        <Button title="Request permission" onPress={requestPermission} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {isFocused && (
          <CameraView
            style={{ flex: 1 }}
            barcodeScannerSettings={{
              barcodeTypes: [
                "ean13",
                "ean8",
                "upc_a",
                "upc_e",
                "code128",
                "code39",
                "code93",
                "itf14",
              ],
            }}
            onBarcodeScanned={({ data, type }) => {
              if (scanning.current) return; // Ignore while waiting for OK
              // Add only data to buffer (max 3 items)
              scanBuffer.current.push(data);
              if (scanBuffer.current.length > 3) scanBuffer.current.shift();
              // Confirm if the same data is scanned 3 times in a row
              if (
                scanBuffer.current.length === 3 &&
                scanBuffer.current.every((v) => v === data)
              ) {
                setPendingBarcode({ value: data, type }); // Show temporarily
                scanBuffer.current = [];
                scanning.current = true; // Stop scanning while waiting for OK
              }
            }}
          />
        )}
        {/* Scan target frame */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: 240,
              height: 80,
              borderWidth: 3,
              borderColor: "#00c853",
              borderRadius: 12,
              backgroundColor: "rgba(255,255,255,0.05)",
            }}
          />
        </View>
      </View>
      {/* Show dialog if there is a pending barcode */}
      {pendingBarcode && (
        <View
          style={{
            position: "absolute",
            bottom: 120,
            left: 0,
            right: 0,
            alignItems: "center",
            zIndex: 10,
          }}
        >
          <View
            style={{
              backgroundColor: "white",
              padding: 16,
              borderRadius: 12,
              minWidth: 240,
              alignItems: "center",
              shadowColor: "#000",
              shadowOpacity: 0.2,
              shadowRadius: 8,
            }}
          >
            <Text style={{ fontWeight: "bold", marginBottom: 8 }}>
              Scan Result
            </Text>
            <Text style={{ fontSize: 16, marginBottom: 12 }}>
              {pendingBarcode.value}
            </Text>
            <Text style={{ fontSize: 12, color: "#888", marginBottom: 8 }}>
              {pendingBarcode.type}
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Button
                title="OK"
                onPress={() => {
                  const now = new Date();
                  const timestamp = `${now.getFullYear()}/${(now.getMonth() + 1)
                    .toString()
                    .padStart(2, "0")}/${now
                    .getDate()
                    .toString()
                    .padStart(2, "0")} ${now
                    .getHours()
                    .toString()
                    .padStart(2, "0")}:${now
                    .getMinutes()
                    .toString()
                    .padStart(2, "0")}:${now
                    .getSeconds()
                    .toString()
                    .padStart(2, "0")}`;
                  if (pendingBarcode) {
                    setBarcodeList((prev) => [
                      {
                        value: pendingBarcode.value,
                        type: pendingBarcode.type,
                        timestamp,
                      },
                      ...prev,
                    ]);
                  }
                  setPendingBarcode(null);
                  setTimeout(() => {
                    scanning.current = false;
                  }, 300); // Resume scanning after OK
                }}
              />
              <Button
                title="Cancel"
                color="#888"
                onPress={() => {
                  setPendingBarcode(null);
                  setTimeout(() => {
                    scanning.current = false;
                  }, 300); // Resume scanning after cancel
                }}
              />
            </View>
          </View>
        </View>
      )}

      {/* Scan history list */}
      {barcodeList.length > 0 && (
        <View
          style={{
            position: "absolute",
            bottom: 40,
            left: 0,
            right: 0,
            alignItems: "center",
            maxHeight: 200,
          }}
        >
          <View
            style={{
              backgroundColor: "white",
              paddingVertical: 10,
              paddingHorizontal: 20,
              borderRadius: 8,
              width: "100%",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 4,
                gap: 8,
              }}
            >
              <Text style={{ fontWeight: "bold", flex: 1 }}>Scan History</Text>
              <Button
                title="Export CSV"
                color="#388e3c"
                onPress={async () => {
                  try {
                    const header = "No.,Value,Type,Timestamp";
                    const rows = barcodeList.map(
                      (item, idx) =>
                        `${barcodeList.length - idx},"${item.value.replace(
                          /"/g,
                          '""'
                        )}",${item.type},${item.timestamp}`
                    );
                    const csv = [header, ...rows].join("\n");
                    const fileUri =
                      FileSystem.cacheDirectory + "scan_history.csv";
                    await FileSystem.writeAsStringAsync(fileUri, csv, {
                      encoding: FileSystem.EncodingType.UTF8,
                    });
                    await Sharing.shareAsync(fileUri, {
                      mimeType: "text/csv",
                      dialogTitle: "Share scan_history.csv",
                    });
                  } catch {
                    Alert.alert("Error", "Failed to export CSV file.");
                  }
                }}
              />
              <Button
                title="Clear All"
                color="#1976d2"
                onPress={() => {
                  Alert.alert(
                    "Clear all history?",
                    "Are you sure you want to delete all scan history?",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "OK",
                        style: "destructive",
                        onPress: () => setBarcodeList([]),
                      },
                    ]
                  );
                }}
              />
            </View>
            <ScrollView style={{ maxHeight: 180 }}>
              {barcodeList.map((item, idx) => (
                <View
                  key={idx}
                  style={{
                    backgroundColor: idx % 2 === 0 ? "#f8f8f8" : "#fff",
                    borderRadius: 6,
                    marginBottom: 4,
                    paddingVertical: 4,
                    paddingHorizontal: 4,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text style={{ fontSize: 14, flex: 1 }}>{item.value}</Text>
                    <Button
                      title="Delete"
                      color="#d32f2f"
                      onPress={() => {
                        setBarcodeList((prev) =>
                          prev.filter((_, i) => i !== idx)
                        );
                      }}
                    />
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginLeft: 2,
                    }}
                  >
                    <Text
                      style={{ fontSize: 11, color: "#888", marginRight: 8 }}
                    >
                      {barcodeList.length - idx}
                    </Text>
                    <Text
                      style={{ fontSize: 11, color: "#888", marginRight: 8 }}
                    >
                      {item.timestamp}
                    </Text>
                    <Text style={{ fontSize: 11, color: "#888" }}>
                      {item.type}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
}
