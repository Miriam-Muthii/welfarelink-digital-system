// 404 – Not Found Middleware Handles unknown routes
export function routeNotFound(req, res, next) {
    res.status(404).json({
        success: false,
        code: "ROUTE_NOT_FOUND",
        message: `Cannot ${req.method} ${req.originalUrl}`,
        timestamp: new Date().toISOString()
    });
}

// Central Error Handler - Handles all thrown / passed errors

export function routeErrorHandler(err, req, res, next) {
    const statusCode = err.statusCode || err.status || 500;

    // Log full error (important for webhooks & queues)
    console.error("[ErrorHandler]", {
        message: err.message,
        stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
        path: req.originalUrl,
        method: req.method
    });

    res.status(statusCode).json({
        success: false,
        code: err.code || "INTERNAL_SERVER_ERROR",
        message: err.message || "Something went wrong",
        ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
        timestamp: new Date().toISOString()
    });
}
