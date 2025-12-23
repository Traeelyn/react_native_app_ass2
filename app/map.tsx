import React, { useEffect, useState } from "react";
import { Alert, Image, StyleSheet, Text, View } from "react-native";
import MapView, { Callout, Marker, PROVIDER_GOOGLE } from "react-native-maps";

// ---------------- Constants ----------------
const API_BASE_URL = "https://comp2140a3.uqcloud.net/api";
const JWT_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw";
const USERNAME = "s4932506";

// ---------------- Interfaces ----------------
interface Field {
  id: number;
  form_id: number;
  name: string;
  field_type: string;
  options?: any;
  required: boolean;
  is_num: boolean;
  order_index: number;
  username: string;
}

interface FormRecord {
  id: number;
  form_id: number;
  values: { [key: string]: any };
  username: string;
}

interface LocationMarker {
  id: number;
  latitude: number;
  longitude: number;
  recordData: FormRecord;
  fieldName: string;
}

interface MapProps {
  formId: number;
  formName?: string;
}

export default function Map({ formId, formName }: MapProps) {
  const [fields, setFields] = useState<Field[]>([]);
  const [markers, setMarkers] = useState<LocationMarker[]>([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState({
    latitude: -27.4975, // Brisbane default
    longitude: 153.0137,
    latitudeDelta: 0.5,
    longitudeDelta: 0.5,
  });

  // ---------------- Helper for API requests ----------------
  const apiRequest = async <T,>(
    endpoint: string,
    method: string = "GET",
    body: any = null
  ): Promise<T> => {
    const options: RequestInit = {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${JWT_TOKEN}`,
      },
    };

    if (body && (method === "POST" || method === "PATCH")) {
      (options.headers as Record<string, string>)["Prefer"] =
        "return=representation";
      options.body = JSON.stringify(body);
    }

    const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json() as Promise<T>;
  };

  // ---------------- Load location data for specific form ----------------
  useEffect(() => {
    const loadMapData = async () => {
      if (!formId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const formFields = await apiRequest<Field[]>(
          `/field?form_id=eq.${formId}&order=order_index.asc`
        );
        setFields(formFields);

        const locationFields = formFields.filter(
          (field) => field.field_type === "location"
        );

        if (locationFields.length === 0) {
          setLoading(false);
          return;
        }

        const records = await apiRequest<FormRecord[]>(
          `/record?form_id=eq.${formId}&order=id.desc`
        );

        const allMarkers: LocationMarker[] = [];

        for (const record of records) {
          for (const locationField of locationFields) {
            const locationValue = record.values[locationField.name];

            if (
              locationValue &&
              typeof locationValue === "object" &&
              locationValue.lat &&
              locationValue.lon
            ) {
              allMarkers.push({
                id: record.id,
                latitude: locationValue.lat,
                longitude: locationValue.lon,
                recordData: record,
                fieldName: locationField.name,
              });
            }
          }
        }

        setMarkers(allMarkers);

        if (allMarkers.length > 0) {
          const lats = allMarkers.map((m) => m.latitude);
          const lons = allMarkers.map((m) => m.longitude);

          const minLat = Math.min(...lats);
          const maxLat = Math.max(...lats);
          const minLon = Math.min(...lons);
          const maxLon = Math.max(...lons);

          setRegion({
            latitude: (minLat + maxLat) / 2,
            longitude: (minLon + maxLon) / 2,
            latitudeDelta: Math.max((maxLat - minLat) * 1.5, 0.1),
            longitudeDelta: Math.max((maxLon - minLon) * 1.5, 0.1),
          });
        }

        console.log(
          `Loaded ${allMarkers.length} location markers for form ${formId}`
        );
      } catch (error) {
        console.error("Error loading map data:", error);
        Alert.alert("Error", "Failed to load location data");
      } finally {
        setLoading(false);
      }
    };

    loadMapData();
  }, [formId]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Loading map data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        region={region}
        showsUserLocation
        showsMyLocationButton
      >
        {markers.map((marker) => {
          const { recordData } = marker;
          const imageField = fields.find((f) => f.field_type === "image");
          const imageValue = imageField
            ? recordData.values[imageField.name]
            : null;

          return (
            <Marker
              key={`${marker.id}-${marker.fieldName}`}
              coordinate={{
                latitude: marker.latitude,
                longitude: marker.longitude,
              }}
              pinColor="#CF2F61"
            >
              <Callout>
                <View style={{ maxWidth: 220 }}>
                  {/* Show uploaded image if present */}
                  {imageValue ? (
                    <View
                      style={{ alignItems: "center", justifyContent: "center" }}
                    >
                      <Image
                        source={{
                          uri:
                            imageValue.startsWith("http") ||
                            imageValue.startsWith("file://") ||
                            imageValue.startsWith("data:")
                              ? imageValue
                              : `${API_BASE_URL}/${imageValue}`,
                        }}
                        style={styles.calloutImage}
                      />
                    </View>
                  ) : (
                    <Text
                      style={{ fontSize: 12, color: "#999", marginBottom: 4 }}
                    >
                      No image uploaded
                    </Text>
                  )}

                  {/* Show location coordinates */}
                  {marker.recordData.values[marker.fieldName] && (
                    <Text style={styles.calloutText}>
                      📍 Lat:{" "}
                      {marker.recordData.values[marker.fieldName].lat.toFixed(
                        5
                      )}
                      , Lon:{" "}
                      {marker.recordData.values[marker.fieldName].lon.toFixed(
                        5
                      )}
                    </Text>
                  )}
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      {/* Info overlay */}
      <View style={styles.infoBox}>
        {markers.length === 0 ? (
          <>
            <Text style={styles.noDataText}>No location data found</Text>
            <Text style={styles.noDataSubtext}>
              Submit forms to see markers here.
            </Text>
          </>
        ) : (
          <Text style={styles.infoText}>
            {markers.length} location{markers.length !== 1 ? "s" : ""} on this
            form
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8F8F8",
    padding: 20,
  },
  map: { width: "100%", height: "100%" },
  loadingText: { fontSize: 16, color: "#666", textAlign: "center" },
  noDataText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
    marginBottom: 10,
  },
  noDataSubtext: { fontSize: 15, color: "#777", textAlign: "center" },
  infoBox: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    padding: 12,
    borderRadius: 8,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  infoText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
  },
  calloutTitle: { fontWeight: "700", marginBottom: 6 },
  calloutText: { fontSize: 13, color: "#333" },
  calloutImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
    marginBottom: 8,
  },
});
