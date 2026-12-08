package com.laviab.backend.service.customer;

import com.laviab.backend.dto.request.UserAddressRequest;
import com.laviab.backend.dto.response.UserAddressResponse;
import com.laviab.backend.entity.User;
import com.laviab.backend.entity.UserAddress;
import com.laviab.backend.mapper.UserAddressMapper;
import com.laviab.backend.repository.UserAddressRepository;
import com.laviab.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class UserAddressService {

    private final UserAddressRepository addressRepository;
    private final UserRepository userRepository;
    private final UserAddressMapper addressMapper;

    public UserAddressService(
            UserAddressRepository addressRepository,
            UserRepository userRepository,
            UserAddressMapper addressMapper
    ) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
        this.addressMapper = addressMapper;
    }

    @Transactional(readOnly = true)
    public List<UserAddressResponse> getMyAddresses(String email) {

        User user = getUser(email);

        return addressRepository
                .findByUser_IdAndActiveTrueOrderByDefaultAddressDescCreatedAtDesc(
                        user.getId()
                )
                .stream()
                .map(addressMapper::toResponse)
                .toList();
    }

    @Transactional
    public UserAddressResponse createAddress(
            String email,
            UserAddressRequest request
    ) {
        User user = getUser(email);

        UserAddress address = addressMapper.toEntity(request);

        address.setUser(user);
        address.setActive(true);

        boolean firstAddress =
                !addressRepository.existsByUser_IdAndActiveTrue(user.getId());

        boolean makeDefault =
                firstAddress || Boolean.TRUE.equals(request.getDefaultAddress());

        if (makeDefault) {
            addressRepository.clearDefaultAddress(user.getId());
        }

        address.setDefaultAddress(makeDefault);

        return addressMapper.toResponse(
                addressRepository.save(address)
        );
    }

    @Transactional
    public UserAddressResponse updateAddress(
            String email,
            Long addressId,
            UserAddressRequest request
    ) {
        User user = getUser(email);

        UserAddress address = getOwnedAddress(
                user.getId(),
                addressId
        );

        if (Boolean.TRUE.equals(request.getDefaultAddress())) {
            addressRepository.clearDefaultAddress(user.getId());
        }

        addressMapper.copyToEntity(address, request);

        return addressMapper.toResponse(
                addressRepository.save(address)
        );
    }

    @Transactional
    public void deleteAddress(String email, Long addressId) {

        User user = getUser(email);

        UserAddress address = getOwnedAddress(
                user.getId(),
                addressId
        );

        boolean wasDefault =
                Boolean.TRUE.equals(address.getDefaultAddress());

        address.setActive(false);
        address.setDefaultAddress(false);

        addressRepository.save(address);

        if (wasDefault) {
            List<UserAddress> remaining =
                    addressRepository
                            .findByUser_IdAndActiveTrueOrderByDefaultAddressDescCreatedAtDesc(
                                    user.getId()
                            );

            if (!remaining.isEmpty()) {
                UserAddress nextDefault = remaining.get(0);
                nextDefault.setDefaultAddress(true);
                addressRepository.save(nextDefault);
            }
        }
    }

    @Transactional
    public UserAddressResponse setDefaultAddress(
            String email,
            Long addressId
    ) {
        User user = getUser(email);

        UserAddress address = getOwnedAddress(
                user.getId(),
                addressId
        );

        addressRepository.clearDefaultAddress(user.getId());

        address.setDefaultAddress(true);

        return addressMapper.toResponse(
                addressRepository.save(address)
        );
    }

    @Transactional(readOnly = true)
    public UserAddress getAddressForCheckout(
            String email,
            Long addressId
    ) {
        User user = getUser(email);

        return getOwnedAddress(user.getId(), addressId);
    }

    private User getUser(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException(
                    "Authenticated user is required"
            );
        }

        return userRepository.findByEmail(
                email.trim().toLowerCase(Locale.ROOT)
        ).orElseThrow(() ->
                new IllegalArgumentException("User not found")
        );
    }

    private UserAddress getOwnedAddress(
            Long userId,
            Long addressId
    ) {
        return addressRepository
                .findByUser_IdAndIdAndActiveTrue(userId, addressId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Address not found or does not belong to this user"
                        )
                );
    }
}