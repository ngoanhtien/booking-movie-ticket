package com.booking.movieticket.mapper;

import com.booking.movieticket.dto.request.admin.create.CinemaForCreateRequest;
import com.booking.movieticket.dto.request.admin.update.CinemaForUpdateRequest;
import com.booking.movieticket.dto.response.admin.CinemaResponse;
import com.booking.movieticket.dto.response.admin.create.CinemaCreatedResponse;
import com.booking.movieticket.entity.Cinema;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface CinemaMapper {

    Cinema convertRequestToCinema(CinemaForCreateRequest request);

    @Mapping(target = "logoUrl", ignore = true)
    void updateCinemaFromRequest(CinemaForUpdateRequest request, @MappingTarget Cinema cinema);

    CinemaCreatedResponse convertEntityToCinemaCreatedResponse(Cinema cinema);

    CinemaResponse convertCinemaToResponse(Cinema cinema);
}
