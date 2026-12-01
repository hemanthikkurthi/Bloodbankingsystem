package bb.model;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.google.gson.Gson;

import bb.rep.MenusRepository;
import bb.rep.UsersRepository;

@Service
public class MenusManager {
    @Autowired
    MenusRepository MR;
    @Autowired
    JWTManager JWT;
    @Autowired
    UsersRepository UR;

    @Transactional(readOnly = true)
    public String getMenus() {
        return new Gson().toJson(MR.findAll());
    }

    @Transactional(readOnly = true)
    public String getMenusByRole(String token) {
        String email = JWT.validateToken(token);
        if ("401".equals(email)) return "401::Invalid session";
        return UR.findById(email)
                .map(user -> new Gson().toJson(MR.findbyRole(user.getRole())))
                .orElse("401::User not found");
    }
}
