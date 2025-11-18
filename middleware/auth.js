// Authentication middleware
// ADD THIS TO ROUTES THAT NEED AUTHENTICATIONx
const ensureAuthenticated = (req, res, next) => {
    if (req.session.user && req.session.token) {
        return next();
    }
    return res.redirect("/login");
};

module.exports = ensureAuthenticated
