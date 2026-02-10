export function apiErrorHandler(err, req, res, next) {
    const statusCode = err.statusCode || 500;
    const message = err.message || "Internal server error";

    console.error(err); // log stack

    res.status(statusCode).json({
        success: false,
        error: message
    });
}
