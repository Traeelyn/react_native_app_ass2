import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const API_BASE_URL = "https://comp2140a3.uqcloud.net/api";
const JWT_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw";
const USERNAME = "s4932506";

const apiRequest = async (
  endpoint: string,
  method = "GET",
  body: any = null
) => {
  const options: RequestInit = {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${JWT_TOKEN}`,
    },
  };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
};

export default function AddForms() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const saveForm = async () => {
    if (!name.trim()) return Alert.alert("Error", "Form name is required!");
    if (!description.trim())
      return Alert.alert("Error", "Description is required!");

    try {
      setLoading(true);
      await apiRequest("/form", "POST", {
        name: name.trim(),
        description: description.trim(),
        username: USERNAME,
      });

      Alert.alert("Success", "Form saved successfully!");
      router.replace("/showForms?refresh=true");
      setName("");
      setDescription("");
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to save form.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.header}>Create a New Form</Text>

        {/* --- Form Name --- */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Form Name
            <Text style={styles.required}> *</Text>
          </Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter form name"
            placeholderTextColor="#999"
          />
        </View>

        {/* --- Description --- */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Description
            <Text style={styles.required}> *</Text>
          </Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Enter form description"
            placeholderTextColor="#999"
            multiline
          />
        </View>

        {/* --- Save Button --- */}
        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.7 }]}
          onPress={saveForm}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? "Saving..." : "Save Form"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF7F9",
    padding: 16,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  header: {
    fontSize: 24,
    fontWeight: "700",
    color: "#CF2F61",
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 18,
  },
  label: {
    fontWeight: "600",
    fontSize: 15,
    color: "#333",
    marginBottom: 6,
  },
  required: {
    color: "#CF2F61",
  },
  input: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    backgroundColor: "#F9F9F9",
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: "#333",
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: "#CF2F61",
    paddingVertical: 14,
    borderRadius: 25,
    alignItems: "center",
    marginTop: 10,
    elevation: 3,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
