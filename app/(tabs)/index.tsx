import { CameraView, useCameraPermissions } from "expo-camera";
import React, { useRef, useState } from "react";
import { Button, ScrollView, Text, View } from "react-native";

export default function HomeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [barcodeList, setBarcodeList] = useState<{ value: string; type: string; timestamp: string }[]>([]); // Scan history
  const [pendingBarcode, setPendingBarcode] = useState<{ value: string; type: string } | null>(null); // Pending scan
  const scanBuffer = useRef<string[]>([]); // Recent scan values (data only)
  const scanning = useRef(false);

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
            if (scanning.current) return; // OK待ち中は無視
            // バッファにdataのみ追加（最大3件）
            scanBuffer.current.push(data);
            if (scanBuffer.current.length > 3) scanBuffer.current.shift();
            // 3回連続で同じdataなら確定
            if (
              scanBuffer.current.length === 3 &&
              scanBuffer.current.every((v) => v === data)
            ) {
              setPendingBarcode({ value: data, type }); // 一時表示
              scanBuffer.current = [];
              scanning.current = true; // OK待ち中はスキャン停止
            }
          }}
        />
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
            <Text style={{ fontSize: 12, color: "#888", marginBottom: 8 }}>{pendingBarcode.type}</Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Button
                title="OK"
                onPress={() => {
                  const now = new Date();
                  const timestamp = `${now.getFullYear()}/${(now.getMonth()+1).toString().padStart(2,"0")}/${now.getDate().toString().padStart(2,"0")} ${now.getHours().toString().padStart(2,"0")}:${now.getMinutes().toString().padStart(2,"0")}:${now.getSeconds().toString().padStart(2,"0")}`;
                  if (pendingBarcode) {
                    setBarcodeList((prev) => [
                      { value: pendingBarcode.value, type: pendingBarcode.type, timestamp },
                      ...prev,
                    ]);
                  }
                  setPendingBarcode(null);
                  setTimeout(() => {
                    scanning.current = false;
                  }, 300); // Resume scan after OK
                }}
              />
              <Button
                title="Cancel"
                color="#888"
                onPress={() => {
                  setPendingBarcode(null);
                  setTimeout(() => {
                    scanning.current = false;
                  }, 300); // Resume scan after cancel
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
              }}
            >
              <Text style={{ fontWeight: "bold", flex: 1 }}>Scan History</Text>
              <Button
                title="Clear All"
                color="#1976d2"
                onPress={() => setBarcodeList([])}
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
                      setBarcodeList((prev) => prev.filter((_, i) => i !== idx));
                    }}
                  />
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", marginLeft: 2 }}>
                  <Text style={{ fontSize: 11, color: "#888", marginRight: 8 }}>{item.timestamp}</Text>
                  <Text style={{ fontSize: 11, color: "#888" }}>{item.type}</Text>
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
