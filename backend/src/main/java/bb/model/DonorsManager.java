package bb.model;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.google.gson.Gson;

import bb.rep.DonorsRepository;

@Service
public class DonorsManager {
    @Autowired
    DonorsRepository DR;

    @Transactional
    public String insertdonor(Donors donor) {
        if (!isValid(donor)) return "401::Please complete all donor details";
        try {
            DR.save(donor);
            return "200::New donor added successfully";
        } catch (RuntimeException exception) {
            return "401::Unable to save donor details";
        }
    }

    @Transactional(readOnly = true)
    public String readdonor() {
        try {
            return new Gson().toJson(DR.findAll());
        } catch (RuntimeException exception) {
            return "401::Unable to load donors";
        }
    }

    @Transactional(readOnly = true)
    public String getdonorDetailsbyId(Long id) {
        return DR.findById(id).map(donor -> new Gson().toJson(donor)).orElse("401::Donor not found");
    }

    @Transactional
    public String updatedonor(Donors donor) {
        if (donor == null || donor.getId() == null || !isValid(donor)) return "401::Please complete all donor details";
        if (!DR.existsById(donor.getId())) return "401::Donor not found";
        try {
            DR.save(donor);
            return "200::Donor details updated";
        } catch (RuntimeException exception) {
            return "401::Unable to update donor details";
        }
    }

    @Transactional
    public String deletedonor(Long id) {
        if (id == null || !DR.existsById(id)) return "401::Donor not found";
        try {
            DR.deleteById(id);
            return "200::Donor details deleted successfully";
        } catch (RuntimeException exception) {
            return "401::Unable to delete donor";
        }
    }

    @Transactional(readOnly = true)
    public String getInventory() {
        try {
            Map<String, Long> inventory = DR.findAll().stream().collect(Collectors.groupingBy(this::bloodKey, Collectors.counting()));
            return new Gson().toJson(inventory);
        } catch (RuntimeException exception) {
            return "401::Unable to load inventory";
        }
    }

    private boolean isValid(Donors donor) {
        return donor != null && !isBlank(donor.getName()) && !isBlank(donor.getOrganisation()) && !isBlank(donor.getLocation()) && !isBlank(donor.getBloodgroup()) && !isBlank(donor.getRhfactor()) && !isBlank(donor.getMedicalhistory());
    }

    private String bloodKey(Donors donor) {
        return donor.getBloodgroup().trim().toUpperCase() + donor.getRhfactor().trim();
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
