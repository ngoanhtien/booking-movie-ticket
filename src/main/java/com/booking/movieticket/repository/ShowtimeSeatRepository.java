package com.booking.movieticket.repository;

import com.booking.movieticket.entity.Showtime;
import com.booking.movieticket.entity.ShowtimeSeat;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ShowtimeSeatRepository extends JpaRepository<ShowtimeSeat, Long> {

    /**
     * Find all seats for a specific showtime
     */
    List<ShowtimeSeat> findByShowtimeAndIsDeleted(Showtime showtime,
                                                  boolean isDeleted);

    /**
     * Find all seats for a specific showtime using scheduleId and roomId
     */
    @Query("SELECT ss FROM ShowtimeSeat ss WHERE ss.showtime.id.scheduleId = :scheduleId AND ss.showtime.id.roomId = :roomId")
    List<ShowtimeSeat> findByShowtimeId(@Param("scheduleId") Long scheduleId, @Param("roomId") Long roomId);

    /**
     * Find all ShowtimeSeat entities by their IDs and lock them for update.
     * This is intended to be used during the booking process to prevent concurrent modifications.
     * @param ids List of ShowtimeSeat IDs to find and lock.
     * @return List of locked ShowtimeSeat entities.
     */
    @Query(value = "SELECT ss.*\n" +
            "FROM showtime_seat ss   \n" +
            "inner join seats s2  on s2.seat_id =ss.seat_id \n" +
            "inner join schedules sc on sc.schedule_id=ss.schedule_id \n" +
            "inner join rooms r  on r.room_id =ss.room_id \n" +
            "WHERE \n" +
            "\ts2.seat_id IN :ids \n" +
            "  AND sc.schedule_id = :scheduleId \n" +
            "  AND r.room_id = :roomId \n" +
            "  and ss.is_deleted  = :isDeleted "  ,nativeQuery = true)
    List<ShowtimeSeat> findAllByIdsForUpdate(@Param("ids") List<Long> ids,
                                              @Param("scheduleId") Long scheduleId,
                                              @Param("roomId") Long roomId,
                                              @Param("isDeleted") Boolean isDeleted);

    @Query("SELECT ss FROM ShowtimeSeat ss WHERE ss.booking.id IN :bookingList AND (ss.isDeleted IS NULL OR ss.isDeleted = :isDeleted)")
    List<ShowtimeSeat> findByBookingId(@Param("bookingList") List<Long> bookingList, @Param("isDeleted") Boolean isDeleted);
}