package bb.model;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.google.gson.Gson;

import bb.rep.DonorsRepository;
import bb.rep.RequestsRepository;

@Service
public class RequestsManager {
    @Autowired
    RequestsRepository RR;
    @Autowired
    DonorsRepository DR;

    private static final List<String> BLOOD_GROUPS = Arrays.asList("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-");

    @Transactional
    public synchronized String insertrequest(Requests request) {
        if (!isValid(request)) return "401::Please complete all request details";
        try {
            request.setStatus(isAvailable(request.getBloodgroup(), request.getRhfactor()) ? "accepted" : "pending");
            RR.save(request);
            return "200::New request added successfully (" + request.getStatus() + ")";
        } catch (RuntimeException exception) {
            return "401::Unable to save the request";
        }
    }

    @Transactional(readOnly = true)
    public String readrequest() {
        try {
            return new Gson().toJson(RR.findAll());
        } catch (RuntimeException exception) {
            return "401::Unable to load requests";
        }
    }

    @Transactional(readOnly = true)
    public String getRequestDetailsbyId(Long id) {
        return RR.findById(id).map(request -> new Gson().toJson(request)).orElse("401::Request not found");
    }

    @Transactional
    public synchronized String updaterequest(Requests request) {
        if (request == null || request.getId() == null || !isValid(request)) return "401::Please complete all request details";
        Requests existing = RR.findById(request.getId()).orElse(null);
        if (existing == null) return "401::Request not found";
        try {
            request.setStatus("accepted".equals(existing.getStatus()) || isAvailable(request.getBloodgroup(), request.getRhfactor()) ? "accepted" : "pending");
            RR.save(request);
            return "200::Request details updated (" + request.getStatus() + ")";
        } catch (RuntimeException exception) {
            return "401::Unable to update the request";
        }
    }

    @Transactional
    public String deleterequest(Long id) {
        if (id == null || !RR.existsById(id)) return "401::Request not found";
        try {
            RR.deleteById(id);
            return "200::Request deleted successfully";
        } catch (RuntimeException exception) {
            return "401::Unable to delete the request";
        }
    }

    @Transactional
    public synchronized String acceptRequest(Long id) {
        Requests request = RR.findById(id).orElse(null);
        if (request == null) return "401::Request not found";
        if ("accepted".equals(request.getStatus())) return "200::Request is already accepted";
        if (!isAvailable(request.getBloodgroup(), request.getRhfactor())) return "401::Insufficient inventory";
        request.setStatus("accepted");
        RR.save(request);
        return "200::Request accepted";
    }

    @Transactional(readOnly = true)
    public String getInventory() {
        Map<String, Long> donorInventory = DR.findAll().stream().collect(Collectors.groupingBy(this::bloodKey, LinkedHashMap::new, Collectors.counting()));
        Map<String, Long> acceptedCount = RR.findAll().stream().filter(request -> "accepted".equals(request.getStatus())).collect(Collectors.groupingBy(this::bloodKey, Collectors.counting()));
        Map<String, Long> inventory = new LinkedHashMap<>();
        for (String group : BLOOD_GROUPS) inventory.put(group, Math.max(0L, donorInventory.getOrDefault(group, 0L) - acceptedCount.getOrDefault(group, 0L)));
        return new Gson().toJson(inventory);
    }

    private boolean isAvailable(String bloodgroup, String rhfactor) {
        if (isBlank(bloodgroup) || isBlank(rhfactor)) return false;
        Map<String, Long> inventory = new LinkedHashMap<>();
        DR.findAll().forEach(donor -> inventory.merge(bloodKey(donor), 1L, Long::sum));
        RR.findAll().stream().filter(request -> "accepted".equals(request.getStatus())).forEach(request -> inventory.merge(bloodKey(request), -1L, Long::sum));
        return inventory.getOrDefault(bloodgroup.trim().toUpperCase() + rhfactor.trim(), 0L) > 0;
    }

    private boolean isValid(Requests request) {
        return request != null && !isBlank(request.getName()) && !isBlank(request.getOrganisation()) && !isBlank(request.getLocation()) && !isBlank(request.getBloodgroup()) && !isBlank(request.getRhfactor()) && !isBlank(request.getMedicalhistory());
    }

    private String bloodKey(Requests request) {
        return request.getBloodgroup().trim().toUpperCase() + request.getRhfactor().trim();
    }

    private String bloodKey(Donors donor) {
        return donor.getBloodgroup().trim().toUpperCase() + donor.getRhfactor().trim();
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
