package com.booking.movieticket.repository;

import com.booking.movieticket.entity.Actor;
import com.booking.movieticket.entity.BillFood;
import com.booking.movieticket.entity.compositekey.BillFoodId;
import jakarta.persistence.Tuple;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BillFoodRepository extends JpaRepository<BillFood, BillFoodId>, JpaSpecificationExecutor<BillFood> {
    @Query("select f.name as name ,df.quantity as quantity,f.price  as price from BillFood df " +
            " inner join Bill b on df.bill.id=b.id " +
            "inner join Food f on df.food.id  =f.id " +
            "where b.id = :id")
    List<Tuple> getAllListBillId(Long id);

}
