import { useRouter } from "expo-router";
import { Trash2 } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// ---------------- Constants ----------------
const API_BASE_URL = "https://comp2140a3.uqcloud.net/api";
const JWT_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw";
const USERNAME = "s4932506";

type Form = {
  id: number;
  name: string;
  description?: string;
  username: string;
};

export default function RecordsScreen() {
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Fetch forms from API
  const fetchForms = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/form?username=eq.${USERNAME}`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${JWT_TOKEN}`,
        },
      });

      if (!res.ok) throw new Error(`API error ${res.status}`);
      const data = await res.json();
      setForms(data);
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to fetch forms.");
    } finally {
      setLoading(false);
    }
  };

  const deleteForm = async (formId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/form?id=eq.${formId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${JWT_TOKEN}`,
        },
      });
      if (!res.ok) throw new Error(`API error ${res.status}`);

      setForms(forms.filter((f) => f.id !== formId));
      Alert.alert("Success", "Form deleted successfully.");
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to delete form.");
    }
  };

  // Navigation handlers
  const navigateToForms = () => {
    router.push("/addForms");
  };

  const navigateToRecords = (formId: number) => {
    router.push({
      pathname: "/addField",
      params: { formId: formId.toString() },
    });
  };

  const navigateToFillForms = (formId: number) => {
    router.push({
      pathname: "/fillForm",
      params: { formId: formId.toString() },
    });
  };

  useEffect(() => {
    fetchForms();
  }, []);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Your Forms</Text>

      {/* Add Form Button */}
      <TouchableOpacity style={styles.addButton} onPress={navigateToForms}>
        <Text style={styles.addButtonText}>Add Form</Text>
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator size="large" color="#000" />
      ) : forms.length === 0 ? (
        <Text>No forms available.</Text>
      ) : (
        forms.map((form) => (
          <TouchableOpacity
            key={form.id}
            style={styles.card}
            onPress={() => navigateToRecords(form.id)}
          >
            <View style={styles.cardHeader}>
              <Text style={{ fontWeight: "bold", fontSize: 16 }}>
                {form.name}
              </Text>

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                {/* Delete Button */}
                <TouchableOpacity
                  style={styles.deleteIcon}
                  onPress={() => deleteForm(form.id)}
                >
                  <Trash2 size={22} color="#d9534f" />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={{ color: "#555", marginTop: 4 }}>
              {form.description || "No description"}
            </Text>

            {/* View Form Button */}
            <TouchableOpacity
              style={styles.viewBtn}
              onPress={() => navigateToFillForms(form.id)}
            >
              <Text style={styles.viewBtnText}>View Form</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: "#fff",
    flex: 1,
    paddingTop: 60,
  },
  header: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#EE7E99",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    borderLeftWidth: 5,
    borderLeftColor: "#EE7E99",
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  addButton: {
    backgroundColor: "#EE7E99",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 16,
  },
  addButtonText: {
    color: "white",
    fontWeight: "bold",
  },
  actionButtons: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  deleteIcon: {
    borderRadius: 20,
    padding: 4,
  },
  viewBtn: {
    backgroundColor: "pink",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginTop: 10,
    alignSelf: "flex-start",
  },
  viewBtnText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14,
  },
});
