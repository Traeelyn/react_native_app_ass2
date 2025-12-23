import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DropdownMenu from "../components/dropdown";

// ---------------- Constants ----------------
const API_BASE_URL = "https://comp2140a3.uqcloud.net/api";
const JWT_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw";
const USERNAME = "s4932506";

// ---------------- Types ----------------
interface Field {
  id: number;
  form_id: number;
  name: string;
  field_type: string;
  required: boolean;
  is_num?: boolean;
  order_index?: number;
  username?: string;
  options?: string[] | null;
}

interface Form {
  id: number;
  name: string;
  description: string;
  username: string;
}

interface FormRecord {
  id: number;
  form_id: number;
  values: { [key: string]: any };
  username: string;
  created_at?: string;
}

interface LocationData {
  lat: number;
  lon: number;
}

type ResponseValue = string | LocationData | null;

// ---------------- Component ----------------
export default function FillForms() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const formId = params.formId ? Number(params.formId) : null;

  const [form, setForm] = useState<Form | null>(null);
  const [fields, setFields] = useState<Field[]>([]);
  const [responses, setResponses] = useState<{ [key: number]: ResponseValue }>(
    {}
  );
  const [records, setRecords] = useState<FormRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"edit" | "records">("edit");
  const [loadingRecords, setLoadingRecords] = useState(false);

  // ---------------- Helper for API requests ----------------
  const apiRequest = async (
    endpoint: string,
    method: string = "GET",
    body: any = null
  ): Promise<any> => {
    const options: RequestInit = {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${JWT_TOKEN}`,
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
      (options.headers as { [key: string]: string })["Prefer"] =
        "return=representation";
    }

    const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  };

  // ---------------- Load form and fields ----------------
  useEffect(() => {
    const loadFormData = async () => {
      if (!formId) {
        setLoading(false);
        return;
      }

      try {
        // Load form details
        const formData = await apiRequest(`/form?id=eq.${formId}`);
        if (formData && formData.length > 0) {
          setForm(formData[0]);
        }

        // Load fields
        const fieldsData = await apiRequest(
          `/field?form_id=eq.${formId}&order=order_index.asc`
        );

        if (fieldsData.length > 0) {
          const parsedFields = fieldsData.map((f: Field) => ({
            ...f,
            options: f.options ? JSON.parse(f.options as any) : f.options,
          }));
          setFields(parsedFields);
        }
      } catch (err) {
        console.error("Failed to load form data:", err);
        Alert.alert("Error", "Failed to load form");
      } finally {
        setLoading(false);
      }
    };

    loadFormData();
  }, [formId]);

  // ---------------- Handle Input Change ----------------
  const handleInputChange = (fieldId: number, value: ResponseValue) => {
    setResponses((prev) => ({ ...prev, [fieldId]: value }));
  };

  // ---------------- Image Picker ----------------
  const pickImage = async (fieldId: number) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled) {
      handleInputChange(fieldId, result.assets[0].uri);
    }
  };

  // ---------------- Capture Location ----------------
  const captureLocation = async (fieldId: number) => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      return Alert.alert("Permission denied", "Location permission required");
    }
    const loc = await Location.getCurrentPositionAsync({});
    handleInputChange(fieldId, {
      lat: loc.coords.latitude,
      lon: loc.coords.longitude,
    });
    Alert.alert("Success", "Location captured!");
  };

  // ---------------- Validate Required Fields ----------------
  const validateResponses = (): boolean => {
    for (const field of fields) {
      if (field.required && !responses[field.id]) {
        Alert.alert("Required Field Missing", `Please fill in: ${field.name}`);
        return false;
      }
    }
    return true;
  };

  // ---------------- Save Form ----------------
  const saveForm = async () => {
    if (!validateResponses()) return;

    try {
      const values: { [key: string]: any } = {};
      fields.forEach((field) => {
        const value = responses[field.id];
        if (value !== undefined && value !== null) {
          values[field.name] = JSON.parse(JSON.stringify(value));
        }
      });

      const payload = {
        form_id: formId,
        values,
        username: USERNAME,
      };

      await apiRequest("/record", "POST", payload);

      Alert.alert("Success", "Record saved successfully!");
      setResponses({});
    } catch (error: any) {
      console.error("Error submitting record:", error);
      Alert.alert("Error", "Failed to save record.");
    }
  };

  // ---------------- Render Field Value ----------------
  const renderFieldValue = (
    fieldName: string,
    value: any,
    fieldType: string
  ) => {
    if (value === null || value === undefined) {
      return <Text style={styles.fieldValue}>-</Text>;
    }

    if (
      fieldType === "location" &&
      typeof value === "object" &&
      value.lat &&
      value.lon
    ) {
      return (
        <Text style={styles.fieldValue}>
          Lat: {value.lat.toFixed(6)}, Lon: {value.lon.toFixed(6)}
        </Text>
      );
    }

    if (fieldType === "image" && typeof value === "string") {
      return (
        <Image
          source={{ uri: value }}
          style={styles.recordImagePreview}
          resizeMode="cover"
        />
      );
    }

    if (typeof value === "object") {
      const values = Object.values(value);
      return <Text style={styles.fieldValue}>{values.join(", ")}</Text>;
    }

    return <Text style={styles.fieldValue}>{String(value)}</Text>;
  };

  // ---------------- Loading ----------------
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading form...</Text>
      </View>
    );
  }

  if (!form) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Form not found</Text>
      </View>
    );
  }

  // ---------------- Navigate To Filter Criteria Section ----------------
  const navigateToFilterCriteria = () => {
    if (!formId) {
      Alert.alert("Error", "No form selected");
      return;
    }
    router.push({
      pathname: "/filterCriteria",
      params: { formId: formId.toString() },
    });
  };

  // ---------------- Main UI ----------------
  return (
    <ScrollView style={styles.container}>
      {/* --- Edit View --- */}
      {viewMode === "edit" && (
        <>
          <View style={styles.header}>
            <Text style={styles.formTitle}>{form.name}</Text>
            {form.description && (
              <Text style={styles.formDescription}>{form.description}</Text>
            )}
          </View>

          {fields.map((field) => (
            <View key={field.id} style={styles.fieldCard}>
              <Text style={styles.fieldLabel}>
                {field.name}
                {field.required && <Text style={styles.required}> *</Text>}
              </Text>

              {field.field_type === "text" && (
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter text"
                  placeholderTextColor="#999"
                  value={(responses[field.id] as string) || ""}
                  onChangeText={(text) => handleInputChange(field.id, text)}
                  keyboardType={field.is_num ? "numeric" : "default"}
                />
              )}

              {field.field_type === "multiline" && (
                <TextInput
                  multiline
                  style={styles.multilineInput}
                  placeholder="Enter details"
                  placeholderTextColor="#999"
                  value={(responses[field.id] as string) || ""}
                  onChangeText={(text) => handleInputChange(field.id, text)}
                />
              )}

              {field.field_type === "dropdown" && field.options && (
                <DropdownMenu
                  options={field.options as string[]}
                  value={responses[field.id] as string}
                  placeholder="Select an option"
                  onSelect={(_, val: string) =>
                    handleInputChange(field.id, val)
                  }
                  required={field.required}
                />
              )}

              {field.field_type === "image" && (
                <View>
                  <TouchableOpacity
                    onPress={() => pickImage(field.id)}
                    style={styles.primaryBtn}
                  >
                    <Text style={styles.btnText}>Upload Photo</Text>
                  </TouchableOpacity>
                  {responses[field.id] &&
                    typeof responses[field.id] === "string" && (
                      <Image
                        source={{ uri: responses[field.id] as string }}
                        style={styles.imagePreview}
                      />
                    )}
                </View>
              )}

              {field.field_type === "location" && (
                <View>
                  <TouchableOpacity
                    onPress={() => captureLocation(field.id)}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.btnText}>Capture Location</Text>
                  </TouchableOpacity>
                  {responses[field.id] && (
                    <Text style={styles.locationText}>
                      Location captured: {"\n"}
                      Lat:{" "}
                      {(responses[field.id] as LocationData).lat.toFixed(6)}
                      {"\n"}
                      Lon:{" "}
                      {(responses[field.id] as LocationData).lon.toFixed(6)}
                    </Text>
                  )}
                </View>
              )}
            </View>
          ))}

          <TouchableOpacity onPress={saveForm} style={styles.submitBtn}>
            <Text style={styles.submitBtnText}>Submit Form</Text>
          </TouchableOpacity>
        </>
      )}

      {/* --- Records View --- */}
      {viewMode === "records" && (
        <View style={styles.recordsContainer}>
          {loadingRecords ? (
            <Text style={styles.loadingText}>Loading responses...</Text>
          ) : records.length === 0 ? (
            <View style={{ flex: 1 }}>
              <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
                {/* Your form or records content */}
              </ScrollView>
            </View>
          ) : (
            <>
              <Text style={styles.recordsHeader}>
                Total Responses: {records.length}
              </Text>
              <TouchableOpacity
                style={styles.filterBtn}
                onPress={navigateToFilterCriteria}
              >
                <Text style={styles.filterBtnText}>Filter Records</Text>
              </TouchableOpacity>
              {records.map((record, index) => (
                <View key={record.id} style={styles.recordCard}>
                  <View style={styles.recordHeader}>
                    <Text style={styles.recordTitle}>
                      Response #{records.length - index}
                    </Text>
                  </View>

                  <View style={styles.recordDivider} />

                  {fields.length > 0 ? (
                    fields.map((field) => (
                      <View key={field.id} style={styles.recordFieldContainer}>
                        <Text style={styles.recordFieldLabel}>
                          {field.name}
                          {field.required && (
                            <Text style={styles.required}> *</Text>
                          )}
                        </Text>
                        {renderFieldValue(
                          field.name,
                          record.values[field.name],
                          field.field_type
                        )}
                      </View>
                    ))
                  ) : (
                    <Text style={styles.rawJson}>
                      {JSON.stringify(record.values, null, 2)}
                    </Text>
                  )}
                </View>
              ))}
            </>
          )}
        </View>
      )}
    </ScrollView>
  );
}

// ---------------- Styles ----------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F8",
    padding: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    borderTopWidth: 5,
    borderColor: "#EE7E99",
    marginTop: 20,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#CF2F61",
    marginBottom: 8,
  },
  formDescription: { fontSize: 14, color: "#666", lineHeight: 20 },
  fieldCard: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 10,
    color: "#333",
  },
  required: { color: "#CF2F61" },
  textInput: {
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: "#F9F9F9",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  multilineInput: {
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 8,
    padding: 12,
    height: 100,
    textAlignVertical: "top",
    fontSize: 14,
    backgroundColor: "#F9F9F9",
  },
  dropdown: {
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 8,
    padding: 12,
    backgroundColor: "#F9F9F9",
  },
  dropdownList: { borderRadius: 8, elevation: 5, marginTop: 15, width: 100 },
  dropdownText: { fontSize: 14, color: "#333" },
  primaryBtn: {
    backgroundColor: "#CF2F61",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  secondaryBtn: {
    backgroundColor: "#7D1E44",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  imagePreview: {
    width: 120,
    height: 120,
    marginTop: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DDD",
  },
  locationText: {
    marginTop: 10,
    fontSize: 12,
    color: "#666",
    backgroundColor: "#F0F0F0",
    padding: 10,
    borderRadius: 6,
  },
  submitBtn: {
    backgroundColor: "#CF2F61",
    padding: 16,
    borderRadius: 25,
    alignItems: "center",
    marginVertical: 20,
    elevation: 3,
  },
  submitBtnText: { color: "white", fontWeight: "bold", fontSize: 16 },

  // Navigation + Records Styles
  navBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingVertical: 10,
    marginBottom: 16,
    elevation: 3,
  },
  navButton: { flex: 1, alignItems: "center", paddingVertical: 8 },
  navText: { fontSize: 16, color: "#777", fontWeight: "500" },
  navTextActive: { fontSize: 16, color: "#CF2F61", fontWeight: "700" },
  activeTab: { borderBottomWidth: 3, borderBottomColor: "#CF2F61" },
  recordsContainer: { marginTop: 10 },
  loadingText: {
    textAlign: "center",
    color: "#666",
    fontSize: 16,
    marginTop: 20,
  },
  recordsHeader: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
    textAlign: "center",
    backgroundColor: "white",
    padding: 12,
    borderRadius: 8,
    elevation: 2,
  },
  recordCard: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 18,
    marginBottom: 16,
    elevation: 3,
  },
  recordHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  recordTitle: {
    fontWeight: "700",
    fontSize: 18,
    color: "#CF2F61",
  },
  recordId: {
    fontSize: 12,
    color: "#999",
    fontWeight: "500",
  },
  recordDivider: {
    height: 1,
    backgroundColor: "#E0E0E0",
    marginVertical: 14,
  },
  recordFieldContainer: {
    marginBottom: 14,
  },
  recordFieldLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#444",
    marginBottom: 6,
  },
  fieldValue: {
    fontSize: 15,
    color: "#333",
    lineHeight: 22,
    paddingLeft: 4,
  },
  recordImagePreview: {
    width: 200,
    height: 200,
    borderRadius: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#DDD",
  },
  rawJson: {
    fontSize: 12,
    color: "#666",
    fontFamily: "monospace",
  },

  filterBtn: {
    padding: 15,
    borderRadius: 25,
    alignItems: "center",
    elevation: 3,
    width: "40%",
    borderWidth: 1,
    borderColor: "#CF2F61",
    marginLeft: "60%",
    marginBottom: 10,
  },

  filterBtnText: {
    color: "#CF2F61",
  },
});
