package bb.model;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import bb.rep.UsersRepository;

@Service
public class UsersManager {
    @Autowired
    UsersRepository UR;
    @Autowired
    EmailManager EM;
    @Autowired
    JWTManager JWT;

    public String addUsers(Users user) {
        if (user == null || isBlank(user.getFullname()) || isBlank(user.getEmail()) || isBlank(user.getPassword()) || user.getRole() < 1) {
            return "401::Please provide all required account details";
        }
        String email = user.getEmail().trim().toLowerCase();
        user.setEmail(email);
        if (UR.existsById(email)) return "401::Email is already registered";
        try {
            UR.save(user);
            return "200::User registered successfully";
        } catch (RuntimeException exception) {
            return "401::Unable to create the account";
        }
    }

    public String recoverPassword(String email) {
        if (isBlank(email)) return "401::Enter your registered email";
        try {
            Users user = UR.findById(email.trim().toLowerCase()).orElse(null);
            if (user == null) return "401::No account was found for that email";
            String message = String.format("Dear %s\n\nYour password is: %s", user.getFullname(), user.getPassword());
            return EM.sendEmail(user.getEmail(), "BloodBridge password recovery", message);
        } catch (RuntimeException exception) {
            return "401::Unable to recover the password right now";
        }
    }

    public String validateCredentials(String email, String password) {
        if (isBlank(email) || isBlank(password)) return "401::Enter your email and password";
        if (UR.validatecredentials(email.trim().toLowerCase(), password) > 0) {
            return "200::" + JWT.generateToken(email.trim().toLowerCase());
        }
        return "401::Invalid credentials";
    }

    public String getFullname(String token) {
        String email = JWT.validateToken(token);
        if ("401".equals(email)) return "401::Session expired";
        return UR.findById(email).map(Users::getFullname).orElse("401::User not found");
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
