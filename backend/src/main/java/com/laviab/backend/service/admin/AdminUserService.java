package com.laviab.backend.service.admin;

import com.laviab.backend.dto.response.UserResponse;
import com.laviab.backend.entity.User;
import com.laviab.backend.enums.UserRole;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.UserMapper;
import com.laviab.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class AdminUserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;

    public AdminUserService(UserRepository userRepository, UserMapper userMapper) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllBuyers() {
        return userRepository.findAll().stream()
                .filter(u -> u.getRoles().stream().anyMatch(r -> 
                    UserRole.CUSTOMER.name().equalsIgnoreCase(r.getName()) || 
                    UserRole.MERCHANT.name().equalsIgnoreCase(r.getName())
                ))
                .map(userMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UserResponse getBuyerById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Buyer not found with ID: " + id));
        return userMapper.toResponse(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllEmployees() {
        return userRepository.findAll().stream()
                .filter(u -> u.getRoles().stream().anyMatch(r -> !r.isSystem()))
                .map(userMapper::toResponse)
                .collect(Collectors.toList());
    }
}

