
const express = require("express");
const router = express.Router();

const pool = require("../config/db");

// POST - Create a new issue

router.post("/", async (req, res) => {
    const client = await pool.connect();

    try {
        const {
            title,
            description,
            category,
            severity,
            department,
            lat,
            lng,
            locationLabel,
            userId,
            reporterName,
            photoUrl
        } = req.body;

        if (!title || !description || !category) {
            return res.status(400).json({
                success: false,
                message: "Title, description and category are required"
            });
        }
        // Get advisory analysis from Python service
        let aiAnalysis = null;

        try {
            const aiServiceUrl = (process.env.AI_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
            const aiResponse = await fetch(
                `${aiServiceUrl}/analyze-complaint`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        title,
                        description
                    })
                }
            );

            if (aiResponse.ok) {
                const aiData = await aiResponse.json();
                aiAnalysis = aiData.analysis || null;
            } else {
                console.log("Python analyzer returned an error");
            }

        } catch (error) {
            console.log("Python analyzer unavailable:", error.message);
        }

        await client.query("BEGIN");

        const result = await client.query(
            `INSERT INTO issues (
                title,
                description,
                category,
                location,
                status,
                severity,
                department,
                latitude,
                longitude,
                reporter_id,
                reporter_name,
                photo_url,
                confirmations,
                updates
            )
            VALUES (
                $1, $2, $3, $4, 'Submitted',
                $5, $6, $7, $8, $9, $10, $11,
                1, '[]'::jsonb
            )
            RETURNING id`,
            [
                title,
                description,
                category,
                locationLabel || null,
                severity || "Medium",
                department || null,
                lat ?? null,
                lng ?? null,
                userId || null,
                reporterName || null,
                photoUrl || null
            ]
        );

        const issueId = result.rows[0].id;
        const publicId = `CS-2026-${issueId + 100}`;

        const savedIssue = await client.query(
            `UPDATE issues
             SET public_id = $1
             WHERE id = $2
             RETURNING
                id,
                public_id AS "publicId",
                title,
                description,
                category,
                location AS "locationLabel",
                status,
                severity,
                department,
                latitude AS lat,
                longitude AS lng,
                reporter_id AS "userId",
                reporter_name AS "reporterName",
                confirmations,
                photo_url AS "photoUrl",
                created_at AS "createdAt",
                updates`,
            [publicId, issueId]
        );

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Issue submitted successfully",
            issue: savedIssue.rows[0],
            aiAnalysis,
            advisory: true
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Create issue error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });

    } finally {
        client.release();
    }
});



// GET - Get all issues

// GET - Get all issues
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                id,
                public_id AS "publicId",
                title,
                description,
                category,
                location AS "locationLabel",
                status,
                severity,
                department,
                latitude AS lat,
                longitude AS lng,
                reporter_id AS "userId",
                reporter_name AS "reporterName",
                confirmations,
                photo_url AS "photoUrl",
                created_at AS "createdAt",
                updates
            FROM issues
            ORDER BY id DESC`
        );

        res.status(200).json({
            success: true,
            totalIssues: result.rows.length,
            issues: result.rows
        });

    }
    catch (error) {
        console.error("Get issues error details:", error);
        console.error("Error message:", error?.message);
        console.error("Error stack:", error?.stack);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});




// GET - Get issue by ID

// GET - Get issue by numeric ID or public ID
router.get("/:id", async (req, res) => {
    try {
        const requestedId = req.params.id;

        const isNumericId = /^\d+$/.test(requestedId);

        const query = isNumericId
            ? `SELECT
                id,
                public_id AS "publicId",
                title,
                description,
                category,
                location AS "locationLabel",
                status,
                severity,
                department,
                latitude AS lat,
                longitude AS lng,
                reporter_id AS "userId",
                reporter_name AS "reporterName",
                confirmations,
                photo_url AS "photoUrl",
                created_at AS "createdAt",
                updates
              FROM issues
              WHERE id = $1`
            : `SELECT
                id,
                public_id AS "publicId",
                title,
                description,
                category,
                location AS "locationLabel",
                status,
                severity,
                department,
                latitude AS lat,
                longitude AS lng,
                reporter_id AS "userId",
                reporter_name AS "reporterName",
                confirmations,
                photo_url AS "photoUrl",
                created_at AS "createdAt",
                updates
              FROM issues
              WHERE public_id = $1`;

        const result = await pool.query(query, [requestedId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Issue not found"
            });
        }

        res.status(200).json({
            success: true,
            issue: result.rows[0]
        });

    } catch (error) {
        console.error("Get issue by ID error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});



// POST - Confirm an existing issue (community confirmation)
router.post("/:id/confirm", async (req, res) => {
    try {
        const requestedId = req.params.id;
        const isNumericId = /^\d+$/.test(requestedId);
        const query = isNumericId
            ? `UPDATE issues
               SET confirmations = confirmations + 1
               WHERE id = $1
               RETURNING id, public_id AS "publicId", title, description, category,
                         location AS "locationLabel", status, severity, department,
                         latitude AS lat, longitude AS lng, reporter_id AS "userId",
                         reporter_name AS "reporterName", confirmations, photo_url AS "photoUrl",
                         created_at AS "createdAt", updates`
            : `UPDATE issues
               SET confirmations = confirmations + 1
               WHERE public_id = $1
               RETURNING id, public_id AS "publicId", title, description, category,
                         location AS "locationLabel", status, severity, department,
                         latitude AS lat, longitude AS lng, reporter_id AS "userId",
                         reporter_name AS "reporterName", confirmations, photo_url AS "photoUrl",
                         created_at AS "createdAt", updates`;

        const result = await pool.query(query, [requestedId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Issue not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Issue confirmed successfully",
            issue: result.rows[0]
        });
    } catch (error) {
        console.error("Confirm issue error:", error.message);
        return res.status(500).json({ success: false, message: "Could not confirm issue" });
    }
});

// PATCH - Update issue status

router.patch("/:id", async (req, res) => {
    try {
        const requestedId = req.params.id;
        const { status, note, department, actorName } = req.body;

        const allowedStatus = [
            "Submitted",
            "Acknowledged",
            "In Progress",
            "Resolved",
            "Rejected",
            "Needs More Information"
        ];

        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status"
            });
        }

        const isNumericId = /^\d+$/.test(requestedId);

        const query = isNumericId
            ? "SELECT id FROM issues WHERE id = $1"
            : "SELECT id FROM issues WHERE public_id = $1";

        const existing = await pool.query(query, [requestedId]);

        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Issue not found"
            });
        }

        const issueId = existing.rows[0].id;

        const updateEntry = {
            status,
            note: note || "",
            department: department || null,
            actorName: actorName || "CitySphere Admin",
            timestamp: new Date().toISOString()
        };

        const result = await pool.query(
            `UPDATE issues
             SET status = $1,
                 department = COALESCE($2, department),
                 updates = COALESCE(updates, '[]'::jsonb) || $3::jsonb
             WHERE id = $4
             RETURNING
                id,
                public_id AS "publicId",
                title,
                description,
                category,
                location AS "locationLabel",
                status,
                severity,
                department,
                latitude AS lat,
                longitude AS lng,
                created_at AS "createdAt",
                updates`,
            [status, department || null, JSON.stringify([updateEntry]), issueId]
        );

        res.status(200).json({
            success: true,
            message: "Issue status updated successfully",
            issue: result.rows[0]
        });

    } catch (error) {
        console.error("Update issue error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// DELETE - Delete an issue
router.delete("/:id", async (req, res) => {
    try {
        const issueId = Number(req.params.id);

        if (!Number.isInteger(issueId) || issueId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid issue ID"
            });
        }

        const result = await pool.query(
            `DELETE FROM issues WHERE id = $1 RETURNING id`,
            [issueId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Issue not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Issue deleted successfully"
        });

    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

module.exports = router;

