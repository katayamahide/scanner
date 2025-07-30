import { CameraView, useCameraPermissions } from "expo-camera";
import React, { useRef, useState } from "react";
import { Button, Text, View } from "react-native";

export default function HomeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [barcode, setBarcode] = useState<string | null>(null);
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
          const value = `${type}: ${data}`;
          if (scanning.current) return; // 連続スキャン防止
          // バッファに追加（最大3件）
          scanBuffer.current.push(value);
          if (scanBuffer.current.length > 3) scanBuffer.current.shift();
          // 3回連続で同じ値なら確定
          if (
            scanBuffer.current.length === 3 &&
            scanBuffer.current.every((v) => v === value)
          ) {
            setBarcode(value);
            scanBuffer.current = [];
            scanning.current = true;
            setTimeout(() => {
              scanning.current = false;
            }, 1000); // 1秒間スキャン無効
          }
        }}
      />
      {barcode && (
        <View
          style={{
            position: "absolute",
            bottom: 40,
            left: 0,
            right: 0,
            alignItems: "center",
          }}
        >
          <Text
            style={{ backgroundColor: "white", padding: 10, borderRadius: 8 }}
          >
            スキャン結果: {barcode}
          </Text>
        </View>
      )}
    </View>
  );
}
