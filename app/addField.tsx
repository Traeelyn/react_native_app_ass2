import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Trash2 } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DropdownMenu from "../components/dropdown";
import FilterFunction from "./filterCriteria";
import Map from "./map";
import Records from "./record";

// ---------------- Constants ----------------
const API_BASE_URL = "https://comp2140a3.uqcloud.net/api";
const JWT_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw";
const USERNAME = "s4932506";

// ---------------- Interfaces ----------------
interface Form {
  id: number;
  name: string;
  description: string;
  username: string;
}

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

interface FilterCriteria {
  id: number;
  fieldName: string;
  operator: string;
  value: string;
  logic: "AND" | "OR";
}

// ---------------- Operators ----------------
const NUMERIC_OPERATORS = [
  { label: "Equals", value: "eq" },
  { label: "Greater Than", value: "gt" },
  { label: "Less Than", value: "lt" },
  { label: "Greater or Equal", value: "gte" },
  { label: "Less or Equal", value: "lte" },
];

const STRING_OPERATORS = [
  { label: "Equals", value: "eq" },
  { label: "Contains", value: "contains" },
  { label: "Starts With", value: "startswith" },
];

// ---------------- Component ----------------
export default function AddField() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const [forms, setForms] = useState<Form[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<number | "">("");
  const [fieldsSaved, setFieldsSaved] = useState(false);
  const [viewMode, setViewMode] = useState<"edit" | "responses" | "map">(
    "edit"
  );
  const [records, setRecords] = useState<FormRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [filteredRecords, setFilteredRecords] = useState<FormRecord[]>([]);
  const [showFilterBuilder, setShowFilterBuilder] = useState(false);
  const [filterCriteria, setFilterCriteria] = useState<FilterCriteria[]>([]);
  const allFieldsFilled = fields.every((f) => f.name.trim() !== "");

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

  // ---------------- Load forms ----------------
  useEffect(() => {
    const loadForms = async () => {
      try {
        const formsData = await apiRequest<Form[]>(
          `/form?username=eq.${USERNAME}`
        );
        setForms(formsData);

        const formIdFromParams = params.formId ? Number(params.formId) : null;
        if (formIdFromParams) {
          setSelectedFormId(formIdFromParams);
        } else if (formsData.length > 0 && !selectedFormId) {
          setSelectedFormId(formsData[0].id);
        }
      } catch (err) {
        console.error("Failed to load forms:", err);
      }
    };
    loadForms();
  }, [params.formId]);

  // ---------------- Load fields ----------------
  useEffect(() => {
    const loadFields = async () => {
      if (!selectedFormId) return;
      try {
        const fieldsData = await apiRequest<Field[]>(
          `/field?form_id=eq.${selectedFormId}&order=order_index.asc`
        );

        if (fieldsData.length > 0) {
          const parsedFields = fieldsData.map((f) => ({
            ...f,
            options: f.options ? JSON.parse(f.options) : f.options,
          }));
          setFields(parsedFields);
          setFieldsSaved(true);
        } else {
          const defaultField: Field = {
            id: Date.now(),
            form_id: selectedFormId,
            name: "",
            field_type: "text",
            required: true,
            is_num: false,
            order_index: 1,
            username: USERNAME,
          };
          setFields([defaultField]);
          setFieldsSaved(false);
        }
      } catch (err) {
        console.error("Failed to load fields:", err);
      }
    };
    loadFields();
  }, [selectedFormId]);

  // ---------------- Load Records ----------------
  const loadRecords = async () => {
    if (!selectedFormId) {
      Alert.alert("Error", "No form selected");
      return;
    }

    setLoadingRecords(true);
    try {
      const data = await apiRequest<FormRecord[]>(
        `/record?form_id=eq.${selectedFormId}&order=id.desc`
      );
      setRecords(data);
      setFilteredRecords(data);
      console.log(`Loaded ${data.length} records for form ${selectedFormId}`);
    } catch (error) {
      console.error("Error loading records:", error);
      Alert.alert("Error", "Failed to load records");
    } finally {
      setLoadingRecords(false);
    }
  };

  //Whenever the user navigates back with new filters, parse the filters, update the filter state, and switch to the Responses tab
  useEffect(() => {
    if (params.updatedFilters) {
      try {
        const parsed = JSON.parse(params.updatedFilters as string);
        setFilterCriteria(parsed);
        if (parsed.length > 0) {
          setViewMode("responses");
          applyFilter(parsed, records);
        }
      } catch (err) {
        console.error("Failed to parse updated filters:", err);
      }
    }

    if (params.viewMode === "responses") {
      setViewMode("responses");
    }
  }, [params.updatedFilters, params.viewMode, records]);

  // --- Reapply filters once records are loaded ---
  useEffect(() => {
    if (records.length > 0 && filterCriteria.length > 0) {
      applyFilter(filterCriteria, records);
    }
  }, [records]);

  // ---------------- Delete Records ----------------
  const deleteRecord = async (id: number) => {
    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to delete this record?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              console.log(`Attempting to delete record with ID: ${id}`);

              const response = await fetch(
                `${API_BASE_URL}/record?id=eq.${id}`,
                {
                  method: "DELETE",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${JWT_TOKEN}`,
                  },
                }
              );

              console.log(`Delete response status: ${response.status}`);

              if (!response.ok) {
                const errorText = await response.text();
                console.error("Delete failed:", errorText);
                throw new Error(
                  `Failed to delete: ${response.status} - ${errorText}`
                );
              }

              // update the local state directly
              const newRecords = records.filter((r) => r.id !== id);
              setRecords(newRecords);
              setFilteredRecords(newRecords);

              Alert.alert("Success", "Record deleted successfully");
              console.log(`Successfully deleted record ${id}`);
            } catch (err) {
              console.error("Delete error:", err);
              Alert.alert(
                "Error",
                `Failed to delete record: ${err instanceof Error ? err.message : "Unknown error"}`
              );
            }
          },
        },
      ]
    );
  };

  // ---------------- Copy Records (Json Form) ---------------

  const copyRecord = async (id: number) => {
    try {
      const record = records.find((r) => r.id === id);
      if (!record) {
        Alert.alert("Error", "Record not found");
        return;
      }

      const jsonString = JSON.stringify(record.values, null, 2);

      // ✅ Use Expo Clipboard
      await Clipboard.setStringAsync(jsonString);

      Alert.alert("Copied!", "Record JSON copied to clipboard.");
      console.log("Copied JSON:", jsonString);
    } catch (err) {
      console.error("Failed to copy:", err);
      Alert.alert("Error", "Failed to copy record values");
    }
  };

  // ---------------- Filter Logic ----------------
  const applyFilter = (
    criteriaList: FilterCriteria[],
    allRecords: FormRecord[]
  ) => {
    if (!criteriaList || criteriaList.length === 0) {
      setFilteredRecords(allRecords);
      return;
    }

    const filtered = allRecords.filter((record) => {
      if (record.form_id !== selectedFormId) return false;

      let expression = false;

      criteriaList.forEach((criteria, index) => {
        const field = fields.find((f) => f.name === criteria.fieldName);
        if (!field) return;

        const fieldValue =
          record.values[criteria.fieldName] ??
          record.values[
            Object.keys(record.values).find(
              (key) =>
                key.trim().toLowerCase() ===
                criteria.fieldName.trim().toLowerCase()
            ) || ""
          ];

        if (fieldValue === undefined || fieldValue === null) return;

        let matches = false;
        const criteriaValue = criteria.value.toString().toLowerCase();

        if (field.is_num) {
          const numField = Number(fieldValue);
          const numCriteria = Number(criteria.value);
          if (isNaN(numField) || isNaN(numCriteria)) return;

          switch (criteria.operator) {
            case "eq":
              matches = numField === numCriteria;
              break;
            case "gt":
              matches = numField > numCriteria;
              break;
            case "lt":
              matches = numField < numCriteria;
              break;
            case "gte":
              matches = numField >= numCriteria;
              break;
            case "lte":
              matches = numField <= numCriteria;
              break;
          }
        } else {
          const strField = String(fieldValue).toLowerCase();
          switch (criteria.operator) {
            case "eq":
              matches = strField === criteriaValue;
              break;
            case "contains":
              matches = strField.includes(criteriaValue);
              break;
            case "startswith":
              matches = strField.startsWith(criteriaValue);
              break;
          }
        }

        if (index === 0) expression = matches;
        else if (criteria.logic === "AND") expression = expression && matches;
        else if (criteria.logic === "OR") expression = expression || matches;
      });

      return expression;
    });

    setFilteredRecords(filtered);
    console.log(`✅ Filter applied — ${filtered.length} results`);
  };

  // ---------------- Clear Filter ----------------
  const clearFilters = () => {
    setFilterCriteria([]);
    setFilteredRecords(records);
    console.log("✅ Filters cleared — showing all records");
  };

  // ---------------- CRUD Handlers ----------------
  const addField = () => {
    if (!selectedFormId) {
      Alert.alert("Error", "Please select a form first!");
      return;
    }

    const newField: Field = {
      id: Date.now(),
      form_id: Number(selectedFormId),
      name: "",
      field_type: "text",
      options: [],
      required: false,
      is_num: false,
      order_index: fields.length + 1,
      username: USERNAME,
    };
    setFields([...fields, newField]);
  };

  const deleteField = (id: number) => {
    setFields(fields.filter((f) => f.id !== id));
  };

  const updateField = (id: number, key: keyof Field, value: any) => {
    setFields(fields.map((f) => (f.id === id ? { ...f, [key]: value } : f)));
  };

  const saveFields = async () => {
    if (!selectedFormId) {
      Alert.alert("Error", "Please select a form first!");
      return;
    }

    try {
      for (const f of fields) {
        if (!f.name.trim()) {
          Alert.alert("Error", "All fields must have a name!");
          return;
        }

        if (f.field_type === "dropdown") {
          if (!Array.isArray(f.options) || f.options.length === 0) {
            Alert.alert(
              "Error",
              `Dropdown field "${f.name}" must have at least one option!`
            );
            return;
          }
        }

        const payload: any = {
          form_id: Number(selectedFormId),
          name: f.name,
          field_type: f.field_type,
          options:
            f.field_type === "dropdown"
              ? JSON.stringify(f.options)
              : f.field_type === "location"
                ? JSON.stringify(f.options)
                : null,
          required: f.required,
          is_num: f.is_num,
          order_index: f.order_index,
          username: USERNAME,
        };

        await apiRequest("/field", "POST", payload);
      }

      Alert.alert("Success", "Fields saved successfully!");
      setFieldsSaved(true);
    } catch (err) {
      console.error("Failed to save fields:", err);
      Alert.alert("Error", "Failed to save fields");
    }
  };

  const navigateToForms = () => {
    router.push({ pathname: "/showForms" });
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

  // ---------------- UI ----------------
  return (
    <ScrollView style={styles.container}>
      {/* --- Top Navigation Bar --- */}
      <View style={styles.navBar}>
        <TouchableOpacity
          style={[styles.navButton, viewMode === "edit" && styles.activeTab]}
          onPress={() => setViewMode("edit")}
        >
          <Text
            style={viewMode === "edit" ? styles.navTextActive : styles.navText}
          >
            Edit
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.navButton,
            viewMode === "responses" && styles.activeTab,
          ]}
          onPress={() => {
            setViewMode("responses");
            loadRecords();
          }}
        >
          <Text
            style={
              viewMode === "responses" ? styles.navTextActive : styles.navText
            }
          >
            Records
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, viewMode === "map" && styles.activeTab]}
          onPress={() => setViewMode("map")}
        >
          <Text
            style={viewMode === "map" ? styles.navTextActive : styles.navText}
          >
            Map
          </Text>
        </TouchableOpacity>
      </View>

      {/* --- Edit View --- */}
      {viewMode === "edit" && (
        <>
          {/* --- Form Selector --- */}
          {forms.length > 0 && selectedFormId ? (
            <View style={styles.card}>
              <TextInput
                style={styles.input}
                value={forms.find((f) => f.id === selectedFormId)?.name || ""}
                onChangeText={(text) =>
                  setForms(
                    forms.map((f) =>
                      f.id === selectedFormId ? { ...f, name: text } : f
                    )
                  )
                }
                placeholder="Enter form title"
              />
              <TextInput
                style={styles.textArea}
                multiline
                numberOfLines={3}
                value={
                  forms.find((f) => f.id === selectedFormId)?.description || ""
                }
                onChangeText={(text) =>
                  setForms(
                    forms.map((f) =>
                      f.id === selectedFormId ? { ...f, description: text } : f
                    )
                  )
                }
                placeholder="Enter form description"
              />
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={async () => {
                  const form = forms.find((f) => f.id === selectedFormId);
                  if (!form) return Alert.alert("Error", "No form selected!");
                  try {
                    await apiRequest(`/form?id=eq.${form.id}`, "PATCH", {
                      name: form.name,
                      description: form.description,
                    });
                    Alert.alert("Success", "Form updated successfully!");
                    navigateToForms();
                  } catch (err) {
                    Alert.alert("Error", "Failed to update form");
                  }
                }}
              >
                <Text style={styles.btnText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.info}>No forms found. Create one first.</Text>
          )}

          {/* --- Dynamic Fields --- */}
          {fields.map((field) => (
            <View key={field.id} style={styles.card}>
              <TextInput
                style={[
                  styles.inputfield,
                  fieldsSaved && { color: "#888", backgroundColor: "#f5f5f5" },
                ]}
                value={field.name}
                placeholder="Field name"
                editable={!fieldsSaved} // disable editing once saved
                onChangeText={(text) => updateField(field.id, "name", text)}
              />

              <DropdownMenu
                label="Field Type"
                options={["text", "multiline", "dropdown", "location", "image"]}
                value={field.field_type}
                placeholder="Select field type"
                style={{ maxWidth: "93%" }}
                onSelect={(_, value) =>
                  updateField(field.id, "field_type", value)
                }
                required
                disabled={fieldsSaved} // disable dropdown when saved
                dropdownListStyle={{ maxWidth: 250, marginTop: 10 }}
              />

              {field.field_type === "dropdown" && (
                <View style={styles.dropdownSection}>
                  <Text style={styles.optionsLabel}>
                    Options (comma-separated)
                  </Text>
                  <TextInput
                    style={[
                      styles.inputfield,
                      fieldsSaved && {
                        color: "#888",
                        backgroundColor: "#f5f5f5",
                      },
                    ]}
                    editable={!fieldsSaved}
                    placeholder="Enter options separated by commas (e.g., Red, Green, Blue)"
                    value={
                      Array.isArray(field.options)
                        ? field.options.join(", ")
                        : field.options || ""
                    }
                    onChangeText={(text) => {
                      const optionsArray = text
                        .split(",")
                        .map((opt) => opt.trim())
                        .filter((opt) => opt !== "");
                      updateField(field.id, "options", optionsArray);
                    }}
                  />
                </View>
              )}

              {!fieldsSaved && (
                <TouchableOpacity
                  style={styles.deleteIcon}
                  onPress={() => deleteField(field.id)}
                >
                  <Trash2 size={22} color="#d9534f" />
                </TouchableOpacity>
              )}

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Required</Text>
                <Switch
                  value={field.required}
                  onValueChange={(val) =>
                    updateField(field.id, "required", val)
                  }
                  disabled={fieldsSaved && allFieldsFilled}
                  trackColor={{ false: "#ccc", true: "#CF2F61" }}
                  thumbColor="#fff"
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Is num</Text>
                <Switch
                  value={field.is_num}
                  onValueChange={(val) => updateField(field.id, "is_num", val)}
                  disabled={
                    (fieldsSaved && allFieldsFilled) ||
                    ["dropdown", "location", "image"].includes(field.field_type)
                  }
                  trackColor={{ false: "#ccc", true: "#CF2F61" }}
                  thumbColor="#fff"
                />
              </View>
            </View>
          ))}

          {!fieldsSaved && (
            <TouchableOpacity style={styles.addBtn} onPress={addField}>
              <Text style={styles.btnText}>
                {fields.length === 0 ? "Add First Field" : "Add Another Field"}
              </Text>
            </TouchableOpacity>
          )}

          {!fieldsSaved && fields.length > 0 && (
            <TouchableOpacity style={styles.saveBtn} onPress={saveFields}>
              <Text style={styles.btnText}>Save Fields</Text>
            </TouchableOpacity>
          )}
        </>
      )}

      {showFilterBuilder && (
        <FilterFunction
          visible={showFilterBuilder}
          fields={fields}
          filterCriteria={filterCriteria}
          setFilterCriteria={setFilterCriteria}
          onClose={() => setShowFilterBuilder(false)}
          onSave={() => {
            setShowFilterBuilder(false);
            applyFilter(filterCriteria, records);
          }}
        />
      )}

      {/* --- Responses View --- */}
      {viewMode === "responses" && (
        <Records
          loadingRecords={loadingRecords}
          records={records}
          fields={fields}
          filteredRecords={filteredRecords}
          filterCriteria={filterCriteria}
          renderFieldValue={renderFieldValue}
          deleteRecord={deleteRecord}
          copyRecord={copyRecord}
          setShowFilterBuilder={setShowFilterBuilder}
          clearFilters={clearFilters}
        />
      )}

      {/* --- Map View --- */}
      {viewMode === "map" && (
        <View style={{ flex: 1, height: 600 }}>
          {fields.some((field) => field.field_type === "location") ? (
            <Map
              formId={Number(selectedFormId)}
              formName={
                forms.find((f) => f.id === selectedFormId)?.name ||
                "Unnamed Form"
              }
            />
          ) : (
            <View style={styles.noLocationContainer}>
              <Text style={styles.noLocationHeader}>
                No location fields found
              </Text>
              <Text style={styles.noLocationText}>
                Map will only appear if there are location fields
              </Text>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

// ---------------- Styles ----------------
const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: "#F8F8F8",
  },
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
  navButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
  },
  navText: {
    fontSize: 16,
    color: "#777",
    fontWeight: "500",
  },
  navTextActive: {
    fontSize: 16,
    color: "#CF2F61",
    fontWeight: "700",
  },
  activeTab: {
    borderBottomWidth: 3,
    borderBottomColor: "#CF2F61",
  },
  card: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
  },
  input: {
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#DDD",
  },
  inputfield: {
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    marginRight: 25,
    borderWidth: 1,
    borderColor: "#DDD",
  },
  textArea: {
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 8,
    height: 100,
    textAlignVertical: "top",
    borderWidth: 1,
    borderColor: "#DDD",
    marginBottom: 10,
  },
  dropdown: {
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#DDD",
    marginRight: 25,
  },
  dropdownList: {
    backgroundColor: "#fff",
    borderRadius: 8,
    elevation: 5,
  },
  dropdownText: {
    fontSize: 16,
    color: "#333",
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  dropdownHighlight: {
    backgroundColor: "#E0E0E0",
    color: "#000",
  },
  saveBtn: {
    backgroundColor: "#CF2F61",
    padding: 14,
    borderRadius: 25,
    alignItems: "center",
  },
  addBtn: {
    backgroundColor: "#E66386",
    padding: 14,
    borderRadius: 25,
    alignItems: "center",
    marginVertical: 10,
  },
  btnText: {
    color: "white",
    fontWeight: "600",
  },
  deleteIcon: {
    position: "absolute",
    top: 10,
    right: 7,
    borderRadius: 20,
    padding: 4,
    elevation: 2,
  },
  info: {
    textAlign: "center",
    color: "#888",
    marginVertical: 20,
  },
  dropdownSection: {
    marginTop: 8,
    marginRight: 25,
  },
  optionsLabel: {
    fontSize: 13,
    color: "#5f6368",
    marginBottom: 12,
    fontWeight: "500",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  optionNumberContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#dadce0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  optionNumber: {
    fontSize: 12,
    color: "#5f6368",
    fontWeight: "500",
  },
  optionInput: {
    flex: 1,
    fontSize: 15,
    color: "#202124",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#dadce0",
  },
  removeOptionBtn: {
    padding: 8,
    marginLeft: 8,
  },
  addOptionBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    paddingVertical: 8,
  },
  addOptionNumber: {
    fontSize: 12,
    color: "#5f6368",
    marginRight: 12,
    width: 28,
    textAlign: "center",
    fontWeight: "500",
  },
  addOptionText: {
    fontSize: 14,
    color: "#5f6368",
    fontWeight: "400",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    marginRight: 25,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  recordsContainer: {
    marginTop: 10,
  },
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
    marginBottom: 20,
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
  recordUsername: {
    fontSize: 13,
    color: "#666",
    marginBottom: 2,
  },
  recordMeta: {
    fontSize: 12,
    color: "#999",
    marginBottom: 2,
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
  noRecordsText: {
    textAlign: "center",
    color: "#666",
    fontSize: 16,
    fontStyle: "italic",
    marginTop: 40,
    backgroundColor: "white",
    padding: 20,
    borderRadius: 10,
    elevation: 2,
  },
  required: {
    color: "#CF2F61",
  },

  is_num: {
    color: "#CF2F61",
  },

  rawJson: {
    fontSize: 12,
    color: "#666",
    fontFamily: "monospace",
  },

  filterControls: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },

  valueInput: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#DDD",
    fontSize: 14,
  },

  applyFilterText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  noLocationContainer: {
    justifyContent: "center",
    textAlign: "center",
    marginTop: 20,
  },

  noLocationHeader: {
    fontSize: 20,
    fontWeight: "700",
    color: "#CF2F61",
    marginBottom: 10,
    textAlign: "center",
  },

  noLocationText: {
    fontSize: 15,
    color: "#777",
    textAlign: "center",
  },
});
