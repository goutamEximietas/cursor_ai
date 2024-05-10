'use strict';

module.exports = {
    up: async (queryInterface:any, Sequelize:any) => {
        // Add candidateStatus column
        await queryInterface.addColumn('Candidates', 'candidateStatus', {
          type: Sequelize.ENUM('PENDING', 'ACTIVE'),
          allowNull: false,
          defaultValue: 'PENDING'
        });
    
        // Add requisitions column
        await queryInterface.addColumn('Candidates', 'requisitions', {
          type: Sequelize.ARRAY(Sequelize.INTEGER),
          allowNull:true
        });
      },
    
      down: async (queryInterface:any, Sequelize:any) => {
        // Remove requisitions column
        await queryInterface.removeColumn('Candidates', 'requisitions');
    
        // Remove candidateStatus column
        await queryInterface.removeColumn('Candidates', 'candidateStatus');
      }
};
