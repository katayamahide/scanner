import { CameraView, useCameraPermissions } from "expo-camera";
import React, { useRef, useState } from "react";
import { Button, Text, View } from "react-native";

export default function HomeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [barcodeList, setBarcodeList] = useState<string[]>([]); // スキャン履歴
  const [pendingBarcode, setPendingBarcode] = useState<string | null>(null); // OK待ちの値
  const scanBuffer = useRef<string[]>([]); // 直近のスキャン値
  const scanning = useRef(false);

  if (!permission) return <Text>カメラの許可を確認中...</Text>;
  if (!permission.granted) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>カメラへのアクセスが許可されていません</Text>
        <Button title="許可をリクエスト" onPress={requestPermission} />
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
            const value = `${type}: ${data}`;
            // バッファに追加（最大3件）
            scanBuffer.current.push(value);
            if (scanBuffer.current.length > 3) scanBuffer.current.shift();
            // 3回連続で同じ値なら確定
            if (
              scanBuffer.current.length === 3 &&
              scanBuffer.current.every((v) => v === value)
            ) {
              setPendingBarcode(value); // 一時表示
              scanBuffer.current = [];
              scanning.current = true; // OK待ち中はスキャン停止
            }
          }}
        />
        {/* スキャンターゲット枠 */}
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
      {/* OK待ちのバーコードがあればダイアログ風に表示 */}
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
              スキャン結果
            </Text>
            <Text style={{ fontSize: 16, marginBottom: 12 }}>
              {pendingBarcode}
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Button
                title="OK"
                onPress={() => {
                  setBarcodeList((prev) => [pendingBarcode, ...prev]);
                  setPendingBarcode(null);
                  setTimeout(() => {
                    scanning.current = false;
                  }, 300); // OK後に少し待ってからスキャン再開
                }}
              />
              <Button
                title="キャンセル"
                color="#888"
                onPress={() => {
                  setPendingBarcode(null);
                  setTimeout(() => {
                    scanning.current = false;
                  }, 300); // キャンセル後もスキャン再開
                }}
              />
            </View>
          </View>
        </View>
      )}

      {/* スキャン履歴リスト */}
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
            <Text style={{ fontWeight: "bold", marginBottom: 4 }}>
              スキャン履歴
            </Text>
            {barcodeList.slice(0, 5).map((item, idx) => (
              <View
                key={idx}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 2,
                }}
              >
                <Text style={{ fontSize: 14, flex: 1 }}>{item}</Text>
                <Button
                  title="削除"
                  color="#d32f2f"
                  onPress={() => {
                    setBarcodeList((prev) => prev.filter((_, i) => i !== idx));
                  }}
                />
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
