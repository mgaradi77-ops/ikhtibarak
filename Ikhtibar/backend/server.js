
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

const app = express();

app.use(cors());
app.use(express.json());

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase environment variables are missing.");
}

const supabase = createClient(supabaseUrl, supabaseKey);

app.get("/", (req, res) => {
    res.json({
        platform: "Ikhtibar",
        status: "running"
    });
});

app.get("/api/subjects", async (req, res) => {
    const { data, error } = await supabase
        .from("subjects")
        .select("id,name,description,icon,academic_level_id")
        .eq("is_active", true);

    if (error) {
        return res.status(500).json({ error: error.message });
    }

    res.json(data);
});

app.listen(process.env.PORT || 3000, () => {
    console.log("Ikhtibar server is running");
});
